'use strict';

/* global $, ajaxify, app, config, require */

(function () {
	const ICONS = { viewers: '.fa-eye', followers: '.fa-bell-o, .fa-bell', authors: '.fa-user' };
	const WORDS = { viewers: '[[global:views]]', followers: '[[global:watching]]', authors: '[[global:posters]]' };
	const wordCache = {};
	const LIST_TEMPLATES = ['recent', 'popular', 'top', 'unread', 'category', 'tag'];

	function t(str) {
		return new Promise((resolve) => {
			require(['translator'], translator => translator.translate(str, resolve));
		});
	}

	function esc(s) {
		return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
			'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;',
		}[c]));
	}

	function unwrap(r) {
		return r && r.response && r.users === undefined && r.lists === undefined ? r.response : r;
	}

	function getApi() {
		return new Promise(resolve => require(['api'], resolve));
	}

	function getBootbox() {
		return new Promise(resolve => require(['bootbox'], resolve));
	}

	function ensureStyle() {
		if (document.getElementById('topic-viewers-style')) {
			return;
		}
		const style = document.createElement('style');
		style.id = 'topic-viewers-style';
		style.textContent = [
			'.tv-clickable{cursor:pointer}',
			'.tv-clickable:hover{opacity:.85}',
			'.tv-user{display:inline-block;line-height:0;text-decoration:none}',
			'.tv-user.tv-hidden{opacity:.5}',
			'.tv-av{width:24px;height:24px;border-radius:50%;object-fit:cover;display:inline-flex;',
			'align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:12px;line-height:1}',
			'.tv-ph .tv-av{background:#adb5bd;cursor:help}',
			'.tv-row{display:flex;line-height:1.3}',
			'.tv-vname{display:none}',
			'.tv-votes.tv-as-list a.tv-vrow{display:flex;align-items:center;gap:8px;padding:2px 4px;border-radius:4px;line-height:1.3}',
			'.tv-votes.tv-as-list a.tv-vrow:hover{background:rgba(127,127,127,.12)}',
			'.tv-votes.tv-as-list .tv-vname{display:inline}',
			'.tv-row.tv-user:hover{background:rgba(127,127,127,.12)}',
		].join('');
		document.head.appendChild(style);
	}

	/* ---------------------------------------------------------------- */
	/* Finding the counters in the topic header                          */
	/* ---------------------------------------------------------------- */
	async function findBadge(type) {
		const info = ajaxify.data.topicViewers || {};
		const custom = info.selectors && info.selectors[type];
		if (custom) {
			const $custom = $(custom).first();
			if ($custom.length) {
				return $custom;
			}
		}
		if (type === 'viewers') {
			const $v = $('[component="topic/viewcount"], [component="topic/views"]').first();
			if ($v.length) {
				return $v;
			}
		}

		const $scope = $('[component="topic/stats"]').length ? $('[component="topic/stats"]') : $(document);
		const notPost = (i, e) => !$(e).closest('[component="post"]').length;

		// Harmony / Persona: every counter badge has its own icon
		let $el = $scope.find('.stats, .badge').filter(notPost)
			.filter((i, e) => $(e).find(ICONS[type]).length > 0).first();
		if ($el.length) {
			return $el;
		}

		// Fallback: the translated label
		if (wordCache[type] === undefined) {
			wordCache[type] = (await t(WORDS[type])).trim().toLowerCase();
		}
		const word = wordCache[type];
		$el = $();
		if (word) {
			$el = $scope.find('.stats').filter(notPost)
				.filter((i, e) => $(e).text().toLowerCase().indexOf(word) !== -1).first();
		}
		return $el;
	}

	/* ---------------------------------------------------------------- */
	/* Lists modal (viewers / followers / authors)                       */
	/* ---------------------------------------------------------------- */
	function getMode() {
		try {
			return window.localStorage.getItem('topic-data:view') === 'list' ? 'list' : 'circles';
		} catch (e) {
			return 'circles';
		}
	}

	function setMode(mode) {
		try {
			window.localStorage.setItem('topic-data:view', mode);
		} catch (e) { /* storage may be unavailable */ }
	}

	function toggleHtml(S, mode) {
		const btn = (m, icon) => `<button type="button" class="btn btn-outline-secondary${mode === m ? ' active' : ''}" data-mode="${m}" title="${esc(S[`modal.view.${m}`] || m)}" aria-label="${esc(S[`modal.view.${m}`] || m)}"><i class="fa-solid ${icon}"></i></button>`;
		return `<div class="btn-group btn-group-sm tv-view-toggle flex-shrink-0" role="group">${btn('circles', 'fa-grip')}${btn('list', 'fa-list')}</div>`;
	}

	// u: {uid, username, userslug, picture, iconText, iconBg}
	function avatarInner(u) {
		const uidAttr = u.uid ? ` data-uid="${u.uid}"` : '';
		return u.picture ?
			`<img class="avatar tv-av"${uidAttr} src="${esc(u.picture)}" alt="${esc(u.username)}" loading="lazy" />` :
			`<span class="avatar tv-av"${uidAttr} style="background-color:${esc(u.iconBg || '#6c757d')}">${esc(u.iconText || String(u.username || '?').charAt(0).toUpperCase())}</span>`;
	}

	function userHref(u) {
		return `${config.relative_path || ''}/user/${esc(u.userslug)}`;
	}

	function tipText(u, S) {
		const when = u.lastview ? new Date(u.lastview).toLocaleString() : '';
		const mark = u.hidden ? `(${S['modal.hidden'] || ''}) ` : '';
		return `${mark}${u.username}${u.count > 1 ? ` (x${u.count})` : ''}${when ? ` - ${when}` : ''}`;
	}

	function circleHtml(u, S, type) {
		if (u.placeholder) {
			return `<span class="tv-user tv-ph" title="${esc(S[`modal.placeholder.${type}`] || '')}"><span class="avatar tv-av">?</span></span>`;
		}
		const uid = u.uid ? ` data-uid="${u.uid}"` : '';
		return `<a href="${userHref(u)}" class="tv-user${u.hidden ? ' tv-hidden' : ''}"${uid} title="${esc(tipText(u, S))}">${avatarInner(u)}</a>`;
	}

	function rowHtml(u, S, type) {
		if (u.placeholder) {
			return `<div class="tv-row tv-ph align-items-center gap-2 py-1 px-1"><span class="avatar tv-av">?</span><span class="text-muted small">${esc(S[`modal.placeholder.${type}`] || '')}</span></div>`;
		}
		const meta = [];
		if (type === 'viewers' || type === 'authors') {
			const tpl = S[`modal.meta.${type}`];
			if (tpl && u.count > 0) {
				meta.push(tpl.replace('%1', u.count));
			}
		}
		if (type === 'viewers' && u.lastview) {
			meta.push(new Date(u.lastview).toLocaleString());
		}
		const uid = u.uid ? ` data-uid="${u.uid}"` : '';
		const mark = u.hidden ? ` <span class="text-muted small">(${esc(S['modal.hidden'] || '')})</span>` : '';
		return `<a href="${userHref(u)}" class="tv-row tv-user align-items-center gap-2 py-1 px-1 rounded${u.hidden ? ' tv-hidden' : ''}"${uid}>
			${avatarInner(u)}
			<span class="flex-grow-1 text-truncate text-body">${esc(u.username)}${mark}</span>
			<span class="text-muted small text-nowrap">${esc(meta.join(' \u00b7 '))}</span>
		</a>`;
	}

	async function openModal(tid, type) {
		ensureStyle();
		const [api, bootbox] = await Promise.all([getApi(), getBootbox()]);

		// Fetch first, so the dialog opens with the translated texts from the server
		let first;
		try {
			first = unwrap(await api.get(`/plugins/topic-data/${tid}`, { type, page: 1, q: '' }));
		} catch (err) {
			require(['alerts'], alerts => alerts.error(err));
			return;
		}

		const S = first.strings || {};
		const note = type === 'viewers' ? (S['modal.note'] || '') : '';
		let mode = getMode();

		const html = `
			<div class="tv-wrap">
				<div class="d-flex justify-content-between align-items-center gap-2 mb-2">
					<div class="tv-summary text-muted small"></div>
					${toggleHtml(S, mode)}
				</div>
				<input type="search" class="form-control form-control-sm mb-3 tv-search d-none" placeholder="${esc(S['modal.search'] || '')}" />
				<div class="tv-list"></div>
				<div class="tv-empty text-muted d-none">${esc(S['modal.empty'] || '')}</div>
				<div class="text-center mt-3"><button type="button" class="btn btn-sm btn-outline-secondary tv-more d-none">${esc(S['modal.more'] || '')}</button></div>
				${note ? `<div class="tv-note small text-muted border-top pt-2 mt-3">${esc(note)}</div>` : ''}
			</div>`;

		const dialog = bootbox.dialog({
			title: esc(S[`modal.title.${type}`] || ''),
			message: html,
			className: 'topic-viewers-modal',
			onEscape: true,
			backdrop: true,
		});

		const $list = dialog.find('.tv-list');
		const $empty = dialog.find('.tv-empty');
		const $more = dialog.find('.tv-more');
		const $search = dialog.find('.tv-search');
		const $summary = dialog.find('.tv-summary');
		let page = 1;
		let query = '';
		let busy = false;
		let searchShown = false;
		let items = [];
		let hasMore = false;

		function renderItems() {
			if (mode === 'list') {
				$list.attr('class', 'tv-list').attr('style', '').html(items.map(u => rowHtml(u, S, type)).join(''));
			} else {
				$list.attr('class', 'tv-list d-flex flex-wrap').attr('style', 'gap:6px').html(items.map(u => circleHtml(u, S, type)).join(''));
			}
			$empty.toggleClass('d-none', items.length > 0);
			$more.toggleClass('d-none', !hasMore);
		}

		function render(data, append) {
			const parts = [(S[`modal.count.${type}`] || '%1').replace('%1', data.registered)];
			if (data.guests !== null && data.guests !== undefined) {
				parts.push((S['modal.guests'] || '%1').replace('%1', data.guests));
			}
			$summary.text(parts.join(' \u00b7 '));

			if (!searchShown && data.registered > 12) {
				$search.removeClass('d-none');
				searchShown = true;
			}
			items = append ? items.concat(data.users) : data.users;
			hasMore = !!data.hasMore;
			renderItems();
		}

		async function load(append) {
			if (busy) {
				return;
			}
			busy = true;
			try {
				render(unwrap(await api.get(`/plugins/topic-data/${tid}`, { type, page, q: query })), append);
			} catch (err) {
				$summary.text(S['modal.error'] || '');
			} finally {
				busy = false;
			}
		}

		render(first, false);

		dialog.on('click', '.tv-view-toggle [data-mode]', function () {
			mode = $(this).attr('data-mode');
			setMode(mode);
			dialog.find('.tv-view-toggle .btn').removeClass('active');
			$(this).addClass('active');
			renderItems();
		});

		let timer = null;
		$search.on('input', function () {
			clearTimeout(timer);
			const val = this.value;
			timer = setTimeout(() => {
				query = val;
				page = 1;
				load(false);
			}, 300);
		});
		$more.on('click', () => {
			page += 1;
			load(true);
		});
		dialog.on('click', 'a.tv-user', () => dialog.modal('hide'));
	}

	/* ---------------------------------------------------------------- */
	/* Votes of the first post (topic lists)                             */
	/* ---------------------------------------------------------------- */
	async function openVotes(tid) {
		const api = await getApi();
		try {
			const row = (ajaxify.data.topics || []).find(x => String(x.tid) === String(tid));
			let pid = row && row.mainPid;
			if (!pid) {
				const topic = await api.get(`/topics/${encodeURIComponent(tid)}`, {});
				pid = topic && topic.mainPid;
			}
			if (!pid) {
				return;
			}
			const data = await api.get(`/posts/${encodeURIComponent(pid)}/voters`, {});
			require(['benchpress', 'modals', 'alerts'], async (Benchpress, modals, alerts) => {
				try {
					const html = await Benchpress.render('modals/votes', data);
					const dialog = await modals.dialog({
						title: '[[global:voters]]',
						message: html,
						className: 'vote-modal',
						show: true,
						onEscape: true,
						backdrop: true,
					});
					dialog.on('click', 'a', () => dialog.modal('hide'));
				} catch (err) {
					alerts.error(err);
				}
			});
		} catch (err) {
			require(['alerts'], alerts => alerts.error(err));
		}
	}

	/* ---------------------------------------------------------------- */
	/* Votes dialog (NodeBB's own, from any entry point): add list view  */
	/* ---------------------------------------------------------------- */
	let stringsPromise = null;
	function getStrings() {
		if (!stringsPromise) {
			stringsPromise = getApi()
				.then(api => api.get('/plugins/topic-data/strings', {}))
				.then(r => (unwrap(r) || {}).strings || {})
				.catch(() => ({}));
		}
		return stringsPromise;
	}

	function enhanceVotes($modal) {
		const $body = $modal.find('.modal-body');
		if ($modal.data('tvEnhanced') || !$body.length) {
			return;
		}
		$modal.data('tvEnhanced', true);
		ensureStyle();

		$body.find('a[href*="/user/"]').each(function () {
			const $a = $(this);
			const name = $a.find('[data-uid]').attr('title') || $a.find('[alt]').attr('alt') || '';
			$a.addClass('tv-vrow').append(`<span class="tv-vname">${esc(name)}</span>`);
		});

		let mode = getMode();
		$body.addClass('tv-votes').toggleClass('tv-as-list', mode === 'list');
		getStrings().then((S) => {
			const $bar = $(`<div class="d-flex justify-content-end mb-2">${toggleHtml(S, mode)}</div>`);
			$body.prepend($bar);
			$bar.on('click', '[data-mode]', function (ev) {
				ev.stopPropagation(); // NodeBB's votes dialog closes on any click that reaches it
				mode = $(this).attr('data-mode');
				setMode(mode);
				$bar.find('.btn').removeClass('active');
				$(this).addClass('active');
				$body.toggleClass('tv-as-list', mode === 'list');
			});
		});
	}

	$(function () {
		new MutationObserver((mutations) => {
			mutations.forEach((m) => {
				m.addedNodes.forEach((node) => {
					if (node.nodeType !== 1) {
						return;
					}
					const $node = $(node);
					const $modals = $node.is('.vote-modal') ? $node : $node.find('.vote-modal');
					$modals.each(function () {
						enhanceVotes($(this));
					});
				});
			});
		}).observe(document.body, { childList: true });
	});

	/* ---------------------------------------------------------------- */
	/* Topic page: make the counters clickable                           */
	/* ---------------------------------------------------------------- */
	async function onTopicPage() {
		const info = ajaxify.data.topicViewers;
		if (!info || !info.lists) {
			return;
		}
		ensureStyle();
		for (const type of ['viewers', 'followers', 'authors']) {
			if (info.lists[type]) {
				// eslint-disable-next-line no-await-in-loop
				const $badge = await findBadge(type);
				if ($badge && $badge.length) {
					$badge.addClass('tv-clickable').attr({ role: 'button', tabindex: 0, 'data-tv-tid': ajaxify.data.tid, 'data-tv-type': type });
				}
			}
		}
	}

	/* ---------------------------------------------------------------- */
	/* Topic lists: views box -> viewers, votes box -> votes             */
	/* ---------------------------------------------------------------- */
	function markList() {
		const info = ajaxify.data && ajaxify.data.topicViewers;
		if (!info) {
			return;
		}
		const canViewers = !!(info.lists && info.lists.viewers);
		if (!canViewers && !info.votes) {
			return;
		}
		ensureStyle();
		const cats = (info.categories || []).map(String);
		const rows = ajaxify.data.topics || [];
		const attrs = (tid, type) => ({ role: 'button', tabindex: 0, 'data-tv-tid': tid, 'data-tv-type': type });

		$('[component="category/topic"]').each(function () {
			const $li = $(this);
			const tid = parseInt($li.attr('data-tid'), 10);
			const cid = String($li.attr('data-cid'));
			if (!(tid > 0)) {
				return;
			}
			if (info.votes) {
				const row = rows.find(x => String(x.tid) === String(tid));
				if (!row || row.votes > 0 || row.votes === undefined) {
					$li.find('.stats-votes').not('.tv-clickable').addClass('tv-clickable').attr(attrs(tid, 'votes'));
				}
			}
			if (canViewers && (!cats.length || cats.indexOf(cid) !== -1)) {
				$li.find('.stats-viewcount').not('.tv-clickable').addClass('tv-clickable').attr(attrs(tid, 'viewers'));
			}
		});
	}

	let lastOpen = 0;
	$(document).on('click keydown', '.tv-clickable[data-tv-tid]', function (ev) {
		if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') {
			return;
		}
		// nested matches: only the innermost box handles the event, and never twice in a row
		if ($(ev.target).closest('.tv-clickable[data-tv-tid]')[0] !== this) {
			return;
		}
		ev.preventDefault();
		if (Date.now() - lastOpen < 600) {
			return;
		}
		lastOpen = Date.now();
		const tid = parseInt($(this).attr('data-tv-tid'), 10);
		const type = $(this).attr('data-tv-type') || 'viewers';
		if (type === 'votes') {
			openVotes(tid);
		} else {
			openModal(tid, type);
		}
	});

	/* ---------------------------------------------------------------- */
	/* Own settings page: "hide me" switches (only for allowed groups)   */
	/* ---------------------------------------------------------------- */
	async function injectSelfHide() {
		if (!app.user || !(app.user.uid > 0)) {
			return;
		}
		if (ajaxify.data.isSelf === false || (ajaxify.data.isSelf === undefined &&
			parseInt(ajaxify.data.uid, 10) !== parseInt(app.user.uid, 10))) {
			return;
		}
		if ($('.tv-self-hide').length) {
			return;
		}

		// Place them inside the "Privacy" group of switches (next to show-email / show-fullname)
		let $anchor = $('#showfullname, #showemail').last().closest('.form-check');
		if (!$anchor.length) {
			$anchor = $('#disableIncomingChats').closest('.form-check');
		}
		if (!$anchor.length) {
			$anchor = $('[data-property]').first().closest('.form-check, .mb-3, div');
		}
		if (!$anchor.length) {
			return;
		}

		const api = await getApi();
		let info;
		try {
			info = unwrap(await api.get('/plugins/topic-data/me'));
		} catch (e) {
			return;
		}
		if (!info || !info.lists || $('.tv-self-hide').length) {
			return;
		}

		const S = info.strings || {};
		['viewers', 'followers'].forEach((type) => {
			const st = info.lists[type];
			if (!st || !st.available) {
				return;
			}
			const id = `tv-self-hide-${type}`;
			const $block = $(`
				<div class="tv-self-hide form-check form-switch mb-2">
					<input class="form-check-input" type="checkbox" role="switch" id="${id}" ${st.hidden ? 'checked' : ''}>
					<label class="form-check-label text-sm" for="${id}">${esc(S[`self.${type}.label`] || '')}</label>
					<div class="form-text">${esc(S[`self.${type}.help`] || '')}</div>
				</div>`);
			$anchor.after($block);
			$anchor = $block;

			$block.find('input').on('change', function () {
				const checked = this.checked;
				api.put('/plugins/topic-data/me', { list: type, hidden: checked }).then(() => {
					require(['alerts'], alerts => alerts.success(S['self.saved'] || 'OK'));
				}).catch((err) => {
					this.checked = !checked;
					require(['alerts'], alerts => alerts.error(err));
				});
			});
		});
	}

	$(window).on('action:ajaxify.end', () => {
		const tpl = (ajaxify.data && ajaxify.data.template) || {};
		if (tpl.topic) {
			onTopicPage();
		} else if (LIST_TEMPLATES.some(name => tpl[name])) {
			markList();
		} else if (tpl['account/settings']) {
			injectSelfHide();
		}
	});

	$(window).on('action:topics.loaded', () => {
		const tpl = (ajaxify.data && ajaxify.data.template) || {};
		if (LIST_TEMPLATES.some(name => tpl[name])) {
			markList();
		}
	});
}());
