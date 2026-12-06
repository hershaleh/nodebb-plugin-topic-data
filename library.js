'use strict';

/* global nodebb */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const nbRequire = p => (typeof nodebb !== 'undefined' ? nodebb.require(p) : require.main.require(p));

const nconf = nbRequire('nconf');
const winston = nbRequire('winston');

const db = nbRequire('./src/database');
const meta = nbRequire('./src/meta');
const user = nbRequire('./src/user');
const groups = nbRequire('./src/groups');
const topics = nbRequire('./src/topics');
const categories = nbRequire('./src/categories');
const privileges = nbRequire('./src/privileges');
const batch = nbRequire('./src/batch');
const routeHelpers = nbRequire('./src/routes/helpers');

const plugin = module.exports;

// Settings hash and DB keys keep their original names on purpose, so renaming the package keeps all data and settings
const SETTINGS_KEY = 'topic-viewers';
const LISTS = ['viewers', 'followers', 'authors'];
const SELF_LISTS = ['viewers', 'followers'];
const HIDDEN_SETS = { // users who opted out of a list
	viewers: 'topicviewers:hiddenusers',
	followers: 'topicviewers:hiddenfollowers',
};
const CONFIG_KEY = 'topicviewers:config';
const PAGE_SIZE = 100;
const DEFAULT_MAX_USERS = 5000; // most recent viewers considered per topic (configurable)
const MAX_USERS_LIMIT = 100000;
const OTHER_LISTS_MAX = 5000;
const MAX_SESSION_TIDS = 50;
const DAY = 24 * 60 * 60 * 1000;

let apiHelpers = null;
let cache = null;
let cacheTs = 0;
let cleanupTimers = [];
let sinceTs = 0; // when viewer recording started
let importedTs = 0; // when read-tracking data was last imported (0 = never)
const importState = { running: false, total: 0, done: 0, added: 0, started: 0, finished: 0, error: '' };
let langData = {};

/* ------------------------------------------------------------------ */
/* Data keys (viewers recording)                                       */
/* ------------------------------------------------------------------ */
// last:  sorted set, uid -> timestamp of last view
// count: hash, uid -> number of recorded visits
// meta:  hash, guests / total counters
// fp:    sorted set, short hash -> time of the last counted guest visit (kept only for the dedupe interval)
const keys = tid => ({
	last: `topicviewers:${tid}:last`,
	count: `topicviewers:${tid}:count`,
	meta: `topicviewers:${tid}:meta`,
	fp: `topicviewers:${tid}:guestfp`, // hashed IP+browser of recent guest visits (deduplication window only)
});

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */
const toBool = (v, def) => {
	if (v === undefined || v === null || v === '') {
		return def;
	}
	return v === true || v === 'true' || v === 'on' || v === '1' || v === 1;
};

const toList = (v) => {
	if (Array.isArray(v)) {
		return v.map(String).filter(Boolean);
	}
	if (typeof v === 'string' && v.length) {
		if (v.startsWith('[')) {
			try {
				const parsed = JSON.parse(v);
				if (Array.isArray(parsed)) {
					return parsed.map(String).filter(Boolean);
				}
			} catch (e) { /* fall through */ }
		}
		return v.split('|').map(s => s.trim()).filter(Boolean);
	}
	return [];
};

const toStr = v => (typeof v === 'string' ? v.trim() : '');

async function getSettings(force) {
	if (!force && cache && Date.now() - cacheTs < 30000) {
		return cache;
	}
	const raw = (await meta.settings.get(SETTINGS_KEY)) || {};
	cache = {
		// viewers
		enabled: toBool(raw.enabled, true),
		showGuests: toBool(raw.showGuests, true),
		allowedCategories: toList(raw.allowedCategories), // empty = all
		viewGroups: toList(raw.viewGroups), // empty = everyone
		excludeGroups: toList(raw.excludeGroups),
		invisibleBehavior: raw.invisibleBehavior === 'show' ? 'show' : 'hide',
		viewersHideGroups: toList(raw.viewersHideGroups),
		viewersHideAll: toBool(raw.viewersHideAll, false),
		viewersPlaceholder: toBool(raw.viewersPlaceholder, false),
		retentionDays: parseInt(raw.retentionDays, 10) || 0,
		maxUsers: Math.min(MAX_USERS_LIMIT, Math.max(1, parseInt(raw.maxUsers, 10) || DEFAULT_MAX_USERS)),
		viewsSelector: toStr(raw.viewsSelector),
		// followers
		followersEnabled: toBool(raw.followersEnabled, false),
		followersCategories: toList(raw.followersCategories),
		followersGroups: toList(raw.followersGroups),
		followersHideGroups: toList(raw.followersHideGroups),
		followersHideAll: toBool(raw.followersHideAll, false),
		followersSelector: toStr(raw.followersSelector),
		// authors
		authorsEnabled: toBool(raw.authorsEnabled, true),
		authorsCategories: toList(raw.authorsCategories),
		authorsGroups: toList(raw.authorsGroups),
		authorsSelector: toStr(raw.authorsSelector),
		// votes
		votesClick: toBool(raw.votesClick, true),
		// performance
		cacheEnabled: toBool(raw.cacheEnabled, false),
		cacheSeconds: Math.min(600, Math.max(5, parseInt(raw.cacheSeconds, 10) || 30)),
	};
	cacheTs = Date.now();
	return cache;
}

function listCfg(type, s) {
	if (type === 'followers') {
		return { enabled: s.followersEnabled, categories: s.followersCategories, groups: s.followersGroups, hideGroups: s.followersHideGroups, hideAll: s.followersHideAll, selector: s.followersSelector };
	}
	if (type === 'authors') {
		return { enabled: s.authorsEnabled, categories: s.authorsCategories, groups: s.authorsGroups, hideGroups: [], hideAll: false, selector: s.authorsSelector };
	}
	return { enabled: s.enabled, categories: s.allowedCategories, groups: s.viewGroups, hideGroups: s.viewersHideGroups, hideAll: s.viewersHideAll, selector: s.viewsSelector };
}

/* ------------------------------------------------------------------ */
/* Built-in translations (independent of NodeBB's language build)      */
/* ------------------------------------------------------------------ */
function loadStrings() {
	langData = {};
	const dir = path.join(__dirname, 'languages');
	fs.readdirSync(dir).forEach((code) => {
		try {
			langData[code] = JSON.parse(fs.readFileSync(path.join(dir, code, 'topic-data.json'), 'utf8'));
		} catch (e) { /* ignore */ }
	});
}

function getStrings(lang) {
	const l = String(lang || '').replace('_', '-');
	const base = l.split('-')[0];
	const key = langData[l] ? l : Object.keys(langData).find(k => k === base || k.split('-')[0] === base);
	return Object.assign({}, langData['en-GB'], key ? langData[key] : {});
}

async function getLang(uid, res) {
	try {
		const config = res && res.locals && res.locals.config
			? res.locals.config
			: await user.getSettings(uid);
		const lang = res && res.locals && res.locals.isAdminPage
			? config.acpLang
			: config.userLang;
		if (lang) {
			return lang;
		}
	} catch (e) { /* fall back to the forum default */ }
	return meta.config.defaultLang || 'en-GB';
}

function subset(strings, prefix) {
	const out = {};
	Object.keys(strings).forEach((k) => {
		if (k.startsWith(prefix)) {
			out[k] = strings[k];
		}
	});
	return out;
}

async function ensureSince() {
	importedTs = parseInt(await db.getObjectField(CONFIG_KEY, 'importedAt'), 10) || 0;
	const stored = parseInt(await db.getObjectField(CONFIG_KEY, 'since'), 10);
	if (stored > 0) {
		sinceTs = stored;
		return;
	}
	sinceTs = Date.now();
	await db.setObjectField(CONFIG_KEY, 'since', sinceTs);
}

function buildCategoryTree(cats) {
	const list = cats.filter(c => c && Number.isInteger(parseInt(c.cid, 10)) && parseInt(c.cid, 10) > 0);
	const byParent = {};
	list.forEach((c) => {
		const parent = parseInt(c.parentCid, 10) || 0;
		(byParent[parent] = byParent[parent] || []).push(c);
	});
	Object.keys(byParent).forEach((k) => {
		byParent[k].sort((a, b) => (parseInt(a.order, 10) || 0) - (parseInt(b.order, 10) || 0));
	});
	const out = [];
	const seen = new Set();
	const add = (c, depth) => {
		seen.add(c.cid);
		out.push({
			cid: c.cid,
			name: c.name,
			parentCid: parseInt(c.parentCid, 10) || 0,
			indent: depth * 24,
			icon: c.icon || 'fa-folder',
			bgColor: c.bgColor || '#888',
			color: c.color || '#fff',
		});
	};
	const walk = (parent, depth) => {
		(byParent[parent] || []).forEach((c) => {
			if (!seen.has(c.cid)) {
				add(c, depth);
				walk(c.cid, depth + 1);
			}
		});
	};
	walk(0, 0);
	list.filter(c => !seen.has(c.cid)).forEach(c => add(c, 0)); // orphans
	return out;
}

/* ------------------------------------------------------------------ */
/* In-memory cache of built lists (optional, per server process)       */
/* ------------------------------------------------------------------ */
const listCache = new Map();

function cacheGet(key, s) {
	if (!s.cacheEnabled) {
		return null;
	}
	const entry = listCache.get(key);
	return entry && Date.now() - entry.ts < s.cacheSeconds * 1000 ? entry.data : null;
}

function cachePut(key, data, s) {
	if (!s.cacheEnabled) {
		return;
	}
	listCache.set(key, { ts: Date.now(), data });
	if (listCache.size > 300) {
		listCache.delete(listCache.keys().next().value); // drop the oldest entry
	}
}

const cacheClear = () => listCache.clear();

function guestFingerprint(req) {
	const secret = String(nconf.get('secret') || '');
	return crypto.createHash('sha256')
		.update(`${req.ip || ''}|${(req.get && req.get('user-agent')) || ''}|${secret}`)
		.digest('hex').slice(0, 16);
}

/* ------------------------------------------------------------------ */
/* Access helpers                                                      */
/* ------------------------------------------------------------------ */
async function getCtx(uid) {
	uid = parseInt(uid, 10) || 0;
	return { uid, admin: uid > 0 && await user.isAdministrator(uid) };
}

async function inAnyGroup(uid, list) {
	if (!(uid > 0) || !list.length) {
		return false;
	}
	const res = await groups.isMemberOfGroups(uid, list);
	return res.some(Boolean);
}

async function membersInAny(uids, names) {
	if (!uids.length || !names.length) {
		return uids.map(() => false);
	}
	const res = await Promise.all(names.map(n => groups.isMembers(uids, n)));
	return uids.map((_, i) => res.some(r => r[i]));
}

async function canView(type, ctx, tid, s, skipReadCheck) {
	const c = listCfg(type, s);
	// admins always see viewers (even when disabled/restricted); other lists only when enabled
	if (ctx.admin && (type === 'viewers' || c.enabled)) {
		return true;
	}
	if (!c.enabled) {
		return false;
	}
	if (c.groups.length && !(await inAnyGroup(ctx.uid, c.groups))) {
		return false;
	}
	if (c.categories.length && tid) {
		const cid = await topics.getTopicField(tid, 'cid');
		if (!c.categories.includes(String(cid))) {
			return false;
		}
	}
	if (!skipReadCheck && tid) {
		return await privileges.topics.can('topics:read', tid, ctx.uid);
	}
	return true;
}

/* ------------------------------------------------------------------ */
/* Recording (viewers only)                                            */
/* ------------------------------------------------------------------ */
async function record(req, tid, s) {
	const uid = parseInt(req.uid, 10) || 0;
	const ua = (req.get && req.get('user-agent')) || '';
	if (uid === 0 && /bot|crawl|spider|slurp|preview|monitor/i.test(ua)) {
		return;
	}
	if (uid > 0 && await inAnyGroup(uid, s.excludeGroups)) {
		return;
	}

	const now = Date.now();
	const interval = (parseInt(meta.config.incrementTopicViewsInterval, 10) || 60) * 60 * 1000;
	let isNewVisit = true;
	if (req.session) {
		const seen = req.session.topicViewersSeen = req.session.topicViewersSeen || {};
		isNewVisit = !seen[tid] || (now - seen[tid]) > interval;
		if (isNewVisit) {
			seen[tid] = now;
			const ids = Object.keys(seen);
			if (ids.length > MAX_SESSION_TIDS) {
				ids.sort((a, b) => seen[a] - seen[b])
					.slice(0, ids.length - MAX_SESSION_TIDS)
					.forEach((id) => { delete seen[id]; });
			}
		}
	}

	const k = keys(tid);
	if (uid > 0) {
		const ops = [db.sortedSetAdd(k.last, now, uid)];
		if (isNewVisit) {
			ops.push(db.incrObjectField(k.count, String(uid)));
			ops.push(db.incrObjectField(k.meta, 'total'));
		}
		await Promise.all(ops);
	} else if (isNewVisit) {
		// Guests: count a visit only if this IP+browser wasn't counted during the interval
		// (clearing cookies or opening private tabs does not create a new guest)
		const fp = guestFingerprint(req);
		const last = await db.sortedSetScore(k.fp, fp);
		if (last && now - last < interval) {
			return;
		}
		await Promise.all([
			db.sortedSetAdd(k.fp, now, fp),
			db.incrObjectField(k.meta, 'guests'),
			db.incrObjectField(k.meta, 'total'),
			db.sortedSetsRemoveRangeByScore([k.fp], '-inf', now - interval),
		]);
	}
}

/* ------------------------------------------------------------------ */
/* Reading the lists                                                   */
/* ------------------------------------------------------------------ */
async function optOutFlags(type, uids, s) {
	if (!HIDDEN_SETS[type] || !uids.length) {
		return uids.map(() => false);
	}
	const c = listCfg(type, s);
	const [opted, inGroups] = await Promise.all([
		db.isSetMembers(HIDDEN_SETS[type], uids),
		// opt-out counts only while the user is still allowed to use it (everyone, or a member of an allowed group)
		c.hideAll ? uids.map(() => true) : membersInAny(uids, c.hideGroups),
	]);
	return uids.map((_, i) => !!(opted[i] && inGroups[i]));
}

async function loadRows(type, tid, s) {
	if (type === 'viewers') {
		const k = keys(tid);
		const [raw, metaData] = await Promise.all([
			db.getSortedSetRevRange(k.last, 0, s.maxUsers - 1),
			db.getObject(k.meta),
		]);
		const ids = raw.map(n => parseInt(n, 10)).filter(n => n > 0);
		const [scores, counts] = ids.length ? await Promise.all([
			db.sortedSetScores(k.last, ids.map(String)),
			db.getObjectFields(k.count, ids.map(String)),
		]) : [[], {}];
		return {
			rows: ids.map((uid, i) => ({ uid, lastview: scores[i], count: parseInt(counts && counts[uid], 10) || 0 })),
			metaData,
		};
	}
	if (type === 'followers') {
		const ids = (await topics.getFollowers(tid)).map(n => parseInt(n, 10)).filter(n => n > 0);
		return { rows: ids.slice(0, OTHER_LISTS_MAX).map(uid => ({ uid })), metaData: null };
	}
	const raw = await db.getSortedSetRevRangeWithScores(`tid:${tid}:posters`, 0, OTHER_LISTS_MAX - 1);
	return {
		rows: raw.map(r => ({ uid: parseInt(r.value, 10), count: parseInt(r.score, 10) || 0 })).filter(r => r.uid > 0),
		metaData: null,
	};
}

// Everything that does not depend on who is looking (cacheable)
async function buildBase(type, tid, s) {
	const { rows: allRows, metaData } = await loadRows(type, tid, s);

	let rows = allRows;
	if (rows.length) {
		const exists = await user.exists(rows.map(r => r.uid));
		rows = rows.filter((_, i) => exists[i]);
	}
	const uids = rows.map(r => r.uid);

	let items = [];
	if (uids.length) {
		const [users, raw, optedOut] = await Promise.all([
			user.getUsersFields(uids, ['uid', 'username', 'userslug', 'picture', 'icon:text', 'icon:bgColor']),
			type === 'viewers' ? db.getObjectsFields(uids.map(id => `user:${id}`), ['status']) : null,
			optOutFlags(type, uids, s),
		]);

		const invisibleHidden = type === 'viewers' && s.invisibleBehavior === 'hide';
		items = users.map((u, i) => {
			// In NodeBB, the "Invisible" status is stored as status === 'offline'
			const invisible = !!(raw && raw[i] && raw[i].status === 'offline');
			return {
				uid: u.uid,
				username: u.username,
				userslug: u.userslug,
				picture: u.picture || '',
				iconText: u['icon:text'],
				iconBg: u['icon:bgColor'],
				lastview: rows[i].lastview,
				count: rows[i].count || 0,
				_hidden: !!(optedOut[i] || (invisibleHidden && invisible)),
			};
		}).filter(u => u.uid > 0 && u.username);

		if (type === 'followers') {
			items.sort((a, b) => a.username.localeCompare(b.username));
		}
	}
	return { items, metaData };
}

async function getBase(type, tid, s) {
	const key = `${type}:${tid}:${s.maxUsers}:${s.invisibleBehavior}`;
	let base = cacheGet(key, s);
	if (!base) {
		base = await buildBase(type, tid, s);
		cachePut(key, base, s);
	}
	return base;
}

async function getList(type, ctx, tid, opts, s) {
	const { items: baseItems, metaData } = await getBase(type, tid, s);

	// Hidden users: admins see them (marked); everyone else gets a "?" placeholder or nothing
	const placeholders = type === 'followers' || (type === 'viewers' && s.viewersPlaceholder);
	let items = baseItems.map((u) => {
		const { _hidden, ...rest } = u;
		if (ctx.admin) {
			return { ...rest, hidden: _hidden };
		}
		if (!_hidden) {
			return rest;
		}
		return placeholders ? { placeholder: true } : null;
	}).filter(Boolean);

	const registered = items.length;
	const q = String(opts.q || '').trim().toLowerCase().slice(0, 50);
	if (q) {
		items = items.filter(u => !u.placeholder && u.username.toLowerCase().includes(q));
	}

	const page = Math.max(1, parseInt(opts.page, 10) || 1);
	const start = (page - 1) * PAGE_SIZE;
	const out = {
		type,
		users: items.slice(start, start + PAGE_SIZE),
		hasMore: items.length > start + PAGE_SIZE,
		registered,
	};
	if (type === 'viewers') {
		out.guests = s.showGuests ? (parseInt(metaData && metaData.guests, 10) || 0) : null;
		out.since = sinceTs;
		out.importedAt = importedTs || null;
	}
	return out;
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */
plugin.init = async function (params) {
	const { router, middleware } = params;
	winston.info('[plugins/topic-data] loaded');
	loadStrings();
	await ensureSince();
	routeHelpers.setupAdminPageRoute(router, '/admin/plugins/topic-data', [middleware.admin.checkPrivileges], renderAdminPage);
	startCleanupJob();
};

plugin.addRoutes = async function ({ router, middleware, helpers }) {
	apiHelpers = helpers;
	const loggedIn = [middleware.ensureLoggedIn];

	// NOTE: '/me' routes must be registered before '/:tid'
	routeHelpers.setupApiRoute(router, 'get', '/topic-data/me', loggedIn, meGetRoute);
	routeHelpers.setupApiRoute(router, 'put', '/topic-data/me', loggedIn, mePutRoute);
	routeHelpers.setupApiRoute(router, 'post', '/topic-data/admin/clear', loggedIn, clearRoute);
	routeHelpers.setupApiRoute(router, 'get', '/topic-data/admin/export/:tid', loggedIn, exportRoute);
	routeHelpers.setupApiRoute(router, 'post', '/topic-data/admin/import', loggedIn, importStartRoute);
	routeHelpers.setupApiRoute(router, 'get', '/topic-data/admin/import', loggedIn, importStatusRoute);
	routeHelpers.setupApiRoute(router, 'get', '/topic-data/strings', [], stringsRoute);
	routeHelpers.setupApiRoute(router, 'get', '/topic-data/:tid', [], listRoute);
};

// Topic page: record the view, and tell the client which lists it may open
plugin.onTopicBuild = async function (hookData) {
	try {
		const { req, templateData } = hookData;
		const tid = templateData && templateData.tid;
		if (!tid) {
			return hookData;
		}
		const s = await getSettings();
		await record(req, tid, s).catch(err => winston.warn(`[topic-data] record failed: ${err.message}`));
		const ctx = await getCtx(req.uid);
		const lists = {};
		const selectors = {};
		for (const type of LISTS) {
			// eslint-disable-next-line no-await-in-loop
			lists[type] = await canView(type, ctx, tid, s, true);
			selectors[type] = listCfg(type, s).selector;
		}
		templateData.topicViewers = { lists, selectors };
	} catch (err) {
		winston.warn(`[topic-data] ${err.message}`);
	}
	return hookData;
};

// Topic lists (recent, category, ...): the client decides per topic, using the category restriction
plugin.onListBuild = async function (hookData) {
	try {
		const { req, templateData } = hookData;
		const s = await getSettings();
		const ctx = await getCtx(req.uid);
		templateData.topicViewers = {
			lists: { viewers: await canView('viewers', ctx, null, s, true) },
			categories: ctx.admin ? [] : s.allowedCategories,
			votes: s.votesClick,
			selectors: { viewers: s.viewsSelector },
		};
	} catch (err) {
		winston.warn(`[topic-data] ${err.message}`);
	}
	return hookData;
};

plugin.addAdminNav = async function (header) {
	header.plugins.push({
		route: '/plugins/topic-data',
		icon: 'fa-eye',
		name: 'Topic Data',
	});
	return header;
};

plugin.onSettingsSet = function (data) {
	if (data && data.plugin === SETTINGS_KEY) {
		cache = null;
		cacheClear();
	}
};

// Remove everything stored about a deleted user (runs in the background, it scans all topics)
plugin.onUserDelete = async function (data) {
	const uid = data && parseInt(data.uid, 10);
	if (!(uid > 0)) {
		return;
	}
	cacheClear();
	await Promise.all(SELF_LISTS.map(type => db.setRemove(HIDDEN_SETS[type], uid)));
	removeUserEverywhere(uid).catch(err => winston.warn(`[topic-data] user cleanup failed: ${err.message}`));
};

plugin.onTopicPurge = async function (data) {
	const tid = data && data.topic && data.topic.tid;
	if (tid) {
		const k = keys(tid);
		await db.deleteAll([k.last, k.count, k.meta, k.fp]);
		cacheClear();
	}
};

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */
// Backfill viewers from NodeBB's own read tracking (uid:<uid>:tids_read: tid -> last time the user read it)
async function runImport() {
	Object.assign(importState, { running: true, total: 0, done: 0, added: 0, started: Date.now(), finished: 0, error: '' });
	try {
		const s = await getSettings(true);
		importState.total = await db.sortedSetCard('users:joindate');
		await batch.processSortedSet('users:joindate', async (uids) => {
			const excluded = await membersInAny(uids, s.excludeGroups);
			for (let i = 0; i < uids.length; i += 1) {
				const uid = uids[i];
				if (!excluded[i]) {
					// eslint-disable-next-line no-await-in-loop
					const rows = await db.getSortedSetRangeWithScores(`uid:${uid}:tids_read`, 0, -1);
					const now = Date.now();
					const valid = rows.filter(r => /^\d+$/.test(String(r.value)) && r.score > 0 && r.score <= now);
					if (valid.length) {
						const tids = valid.map(r => r.value);
						// eslint-disable-next-line no-await-in-loop
						const [exists, current] = await Promise.all([
							db.isSortedSetMembers('topics:tid', tids),
							db.sortedSetsScore(tids.map(tid => keys(tid).last), String(uid)),
						]);
						const bulk = [];
						valid.forEach((r, j) => {
							if (exists[j] && (!current[j] || current[j] < r.score)) { // never overwrite newer data
								bulk.push([keys(r.value).last, r.score, String(uid)]);
							}
						});
						if (bulk.length) {
							// eslint-disable-next-line no-await-in-loop
							await db.sortedSetAddBulk(bulk);
							importState.added += bulk.length;
						}
					}
				}
				importState.done += 1;
			}
		}, { batch: 100, interval: 25 });
		importedTs = Date.now();
		await db.setObjectField(CONFIG_KEY, 'importedAt', importedTs);
		cacheClear();
	} catch (err) {
		importState.error = err.message || 'error';
		winston.error(`[topic-data] import failed: ${err.stack}`);
	}
	importState.running = false;
	importState.finished = Date.now();
}

async function importStartRoute(req, res) {
	if (!(await user.isAdministrator(req.uid))) {
		return apiHelpers.formatApiResponse(403, res);
	}
	if (!importState.running) {
		runImport(); // runs in the background
	}
	apiHelpers.formatApiResponse(200, res, { ...importState });
}

async function importStatusRoute(req, res) {
	if (!(await user.isAdministrator(req.uid))) {
		return apiHelpers.formatApiResponse(403, res);
	}
	apiHelpers.formatApiResponse(200, res, { ...importState });
}

async function removeUserEverywhere(uid) {
	await batch.processSortedSet('topics:tid', async (tids) => {
		await Promise.all(tids.map(async (tid) => {
			const k = keys(tid);
			await Promise.all([
				db.sortedSetRemove(k.last, String(uid)),
				db.deleteObjectField(k.count, String(uid)),
			]);
		}));
	}, { batch: 250 });
}

const csvCell = (v) => {
	let str = String(v == null ? '' : v);
	if (/^[=+\-@\t\r]/.test(str)) {
		str = `'${str}`; // neutralize spreadsheet formulas
	}
	return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

async function exportRoute(req, res) {
	if (!(await user.isAdministrator(req.uid))) {
		return apiHelpers.formatApiResponse(403, res);
	}
	const tid = parseInt(req.params.tid, 10);
	const type = LISTS.includes(req.query.type) ? req.query.type : 'viewers';
	if (!(tid > 0)) {
		return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
	}
	const s = await getSettings();
	const { items } = await buildBase(type, tid, s); // always fresh, never cached
	const header = {
		viewers: ['uid', 'username', 'last_view', 'visits', 'hidden'],
		followers: ['uid', 'username', 'hidden'],
		authors: ['uid', 'username', 'posts'],
	}[type];
	const line = u => ({
		viewers: [u.uid, u.username, u.lastview ? new Date(u.lastview).toISOString() : '', u.count, u._hidden ? 1 : 0],
		followers: [u.uid, u.username, u._hidden ? 1 : 0],
		authors: [u.uid, u.username, u.count],
	}[type]);
	const csv = [header, ...items.map(line)].map(r => r.map(csvCell).join(',')).join('\r\n');
	res.set({
		'Content-Type': 'text/csv; charset=utf-8',
		'Content-Disposition': `attachment; filename="topic-${tid}-${type}.csv"`,
	});
	res.send(`\ufeff${csv}`);
}

// Texts for the dialogs that don't come with a list request (e.g. the votes dialog)
async function stringsRoute(req, res) {
	const strings = subset(getStrings(await getLang(parseInt(req.uid, 10) || 0)), 'modal.');
	apiHelpers.formatApiResponse(200, res, { strings });
}

async function listRoute(req, res) {
	const tid = parseInt(req.params.tid, 10);
	if (!(tid > 0)) {
		return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
	}
	const type = LISTS.includes(req.query.type) ? req.query.type : 'viewers';
	const s = await getSettings();
	const ctx = await getCtx(req.uid);
	if (!(await canView(type, ctx, tid, s, false))) {
		return apiHelpers.formatApiResponse(403, res);
	}
	const data = await getList(type, ctx, tid, { page: req.query.page, q: req.query.q }, s);
	data.strings = subset(getStrings(await getLang(ctx.uid)), 'modal.');
	apiHelpers.formatApiResponse(200, res, data);
}

async function selfAvailability(uid, s) {
	const lists = {};
	for (const type of SELF_LISTS) {
		const c = listCfg(type, s);
		// eslint-disable-next-line no-await-in-loop
		const available = !!(c.enabled && (c.hideAll || (c.hideGroups.length && await inAnyGroup(uid, c.hideGroups))));
		// eslint-disable-next-line no-await-in-loop
		const hidden = available ? !!(await db.isSetMember(HIDDEN_SETS[type], uid)) : false;
		lists[type] = { available, hidden };
	}
	return lists;
}

async function meGetRoute(req, res) {
	const s = await getSettings();
	const lists = await selfAvailability(req.uid, s);
	const strings = subset(getStrings(await getLang(req.uid)), 'self.');
	apiHelpers.formatApiResponse(200, res, { lists, strings });
}

async function mePutRoute(req, res) {
	const type = req.body && req.body.list;
	if (!SELF_LISTS.includes(type)) {
		return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
	}
	const s = await getSettings();
	const lists = await selfAvailability(req.uid, s);
	if (!lists[type].available) {
		return apiHelpers.formatApiResponse(403, res);
	}
	const hidden = toBool(req.body.hidden, false);
	if (hidden) {
		await db.setAdd(HIDDEN_SETS[type], req.uid);
	} else {
		await db.setRemove(HIDDEN_SETS[type], req.uid);
	}
	cacheClear();
	apiHelpers.formatApiResponse(200, res, { list: type, hidden });
}

async function clearRoute(req, res) {
	if (!(await user.isAdministrator(req.uid))) {
		return apiHelpers.formatApiResponse(403, res);
	}
	const body = req.body || {};

	if (body.scope === 'topic') {
		const tid = parseInt(body.tid, 10);
		if (!(tid > 0)) {
			return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
		}
		const k = keys(tid);
		await db.deleteAll([k.last, k.count, k.meta, k.fp]);
	} else if (body.scope === 'user') {
		const uid = parseInt(body.uid, 10);
		if (!(uid > 0)) {
			return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
		}
		await removeUserEverywhere(uid);
	} else if (body.scope === 'all') {
		await batch.processSortedSet('topics:tid', async (tids) => {
			const all = [];
			tids.forEach((tid) => {
				const k = keys(tid);
				all.push(k.last, k.count, k.meta, k.fp);
			});
			await db.deleteAll(all);
		}, { batch: 250 });
		sinceTs = Date.now();
		await db.setObjectField(CONFIG_KEY, 'since', sinceTs);
	} else {
		return apiHelpers.formatApiResponse(400, res, new Error('[[error:invalid-data]]'));
	}
	cacheClear();
	apiHelpers.formatApiResponse(200, res, {});
}

async function renderAdminPage(req, res) {
	const s = await getSettings(true);
	const all = getStrings(await getLang(req.uid, res));
	const strs = {};
	Object.keys(all).forEach((k) => { strs[k.replace(/\./g, '_')] = all[k]; });
	strs.admin_notice = (all['admin.notice'] || '').replace('%1', new Date(sinceTs || Date.now()).toISOString().slice(0, 10));

	const [grps, cats] = await Promise.all([
		groups.getNonPrivilegeGroups('groups:createtime', 0, -1),
		categories.getAllCategoryFields(['cid', 'name', 'parentCid', 'order', 'icon', 'bgColor', 'color']),
	]);
	const j = list => list.join('|');
	res.render('admin/plugins/topic-data', {
		title: strs.admin_title || 'Topic Data',
		strings: strs,
		settings: {
			enabled: s.enabled,
			showGuests: s.showGuests,
			viewersPlaceholder: s.viewersPlaceholder,
			viewersHideAll: s.viewersHideAll,
			followersHideAll: s.followersHideAll,
			followersEnabled: s.followersEnabled,
			authorsEnabled: s.authorsEnabled,
			votesClick: s.votesClick,
			cacheEnabled: s.cacheEnabled,
			cacheSeconds: s.cacheSeconds,
			invisibleHide: s.invisibleBehavior === 'hide',
			invisibleShow: s.invisibleBehavior === 'show',
			retentionDays: s.retentionDays,
			maxUsers: s.maxUsers,
			viewsSelector: s.viewsSelector,
			followersSelector: s.followersSelector,
			authorsSelector: s.authorsSelector,
			allowedCategories: j(s.allowedCategories),
			viewGroups: j(s.viewGroups),
			excludeGroups: j(s.excludeGroups),
			viewersHideGroups: j(s.viewersHideGroups),
			followersCategories: j(s.followersCategories),
			followersGroups: j(s.followersGroups),
			followersHideGroups: j(s.followersHideGroups),
			authorsCategories: j(s.authorsCategories),
			authorsGroups: j(s.authorsGroups),
		},
		groups: grps.map(g => ({ name: g.name })),
		categories: buildCategoryTree(cats),
	});
}

/* ------------------------------------------------------------------ */
/* Retention cleanup (primary process only)                            */
/* ------------------------------------------------------------------ */
async function cleanup() {
	try {
		// Guest fingerprints are only needed for the dedupe window: drop anything older than a day
		await batch.processSortedSet('topics:tid', async (tids) => {
			await db.sortedSetsRemoveRangeByScore(tids.map(tid => keys(tid).fp), '-inf', Date.now() - DAY);
		}, { batch: 250 });

		const s = await getSettings(true);
		if (!(s.retentionDays > 0)) {
			return;
		}
		const cutoff = Date.now() - s.retentionDays * DAY;
		await batch.processSortedSet('topics:tid', async (tids) => {
			for (const tid of tids) {
				const k = keys(tid);
				// eslint-disable-next-line no-await-in-loop
				const old = await db.getSortedSetRangeByScore(k.last, 0, -1, '-inf', cutoff);
				if (old.length) {
					// eslint-disable-next-line no-await-in-loop
					await db.sortedSetRemove(k.last, old);
					// eslint-disable-next-line no-await-in-loop
					await db.deleteObjectFields(k.count, old);
				}
			}
		}, { batch: 250 });
	} catch (err) {
		winston.error(`[topic-data] cleanup failed: ${err.stack}`);
	}
}

function startCleanupJob() {
	cleanupTimers.forEach((t) => { clearTimeout(t); clearInterval(t); });
	cleanupTimers = [];
	if (!nconf.get('runJobs')) {
		return;
	}
	const first = setTimeout(cleanup, 10 * 60 * 1000);
	const repeat = setInterval(cleanup, DAY);
	[first, repeat].forEach((t) => { if (t.unref) { t.unref(); } });
	cleanupTimers.push(first, repeat);
}
