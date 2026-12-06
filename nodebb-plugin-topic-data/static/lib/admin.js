'use strict';

/* global $, define, socket, config */

define('admin/plugins/topic-data', ['alerts', 'api', 'bootbox'], function (alerts, api, bootbox) {
	const ACP = {};
	const HASH = 'topic-viewers'; // settings hash (unchanged on purpose, keeps saved settings)
	const truthy = v => v === true || v === 1 || v === '1' || v === 'true' || v === 'on';

	// The category / group trees are rendered once by the server and cloned into every list
	function buildLists($form) {
		const catHtml = $('#tv-cat-tpl').html() || '';
		const grpHtml = $('#tv-grp-tpl').html() || '';
		$form.find('[data-tv-cats]').each(function () {
			$(this).attr('data-tv-list', $(this).attr('data-tv-cats')).html(catHtml);
		});
		$form.find('[data-tv-groups]').each(function () {
			$(this).attr('data-tv-list', $(this).attr('data-tv-groups')).html(grpHtml);
		});
	}

	// Checkbox lists are mirrored into hidden inputs (data-key) as "a|b|c"
	function listsToChecks($form) {
		$form.find('[data-tv-list]').each(function () {
			const key = $(this).attr('data-tv-list');
			const raw = $form.find(`input[data-key="${key}"]`).val();
			const values = String(raw || '').split('|').filter(Boolean);
			$(this).find('input[type="checkbox"]').each(function () {
				this.checked = values.indexOf(String(this.value)) !== -1;
			});
		});
	}

	function checksToLists($form) {
		$form.find('[data-tv-list]').each(function () {
			const key = $(this).attr('data-tv-list');
			const values = $(this).find('input[type="checkbox"]:checked').map(function () {
				return this.value;
			}).get();
			$form.find(`input[data-key="${key}"]`).val(values.join('|'));
		});
	}

	// Checking a category also checks/unchecks all of its subcategories
	function descendants($boxes, cid, acc) {
		$boxes.filter(`[data-parent="${cid}"]`).each(function () {
			acc.push(this);
			descendants($boxes, this.value, acc);
		});
		return acc;
	}

	// "All / None / N selected" badge next to every list
	function updateCounts($form, $i18n) {
		$form.find('[data-tv-count]').each(function () {
			const key = $(this).attr('data-tv-count');
			const n = $form.find(`[data-tv-list="${key}"] input[type="checkbox"]:checked`).length;
			const empty = $(this).attr('data-empty') === 'none' ? $i18n.attr('data-none') : $i18n.attr('data-all');
			// a matching "everyone" switch makes the group list irrelevant
			const allKey = $(this).attr('data-tv-all');
			const everyone = !!allKey && $form.find(`[data-key="${allKey}"]`).prop('checked');
			const $row = $(this).closest('details');
			$row.css('opacity', everyone ? 0.5 : 1).find('.tv-checklist input').prop('disabled', everyone);
			$(this).text(everyone ? $i18n.attr('data-everyone') : (n ? $i18n.attr('data-selected').replace('%1', n) : empty));
		});
	}

	function collect($form) {
		checksToLists($form);
		const values = {};
		$form.find('[data-key]').each(function () {
			const key = $(this).attr('data-key');
			values[key] = this.type === 'checkbox' ? (this.checked ? 'on' : 'off') : $(this).val();
		});
		return values;
	}

	function fill($form, values) {
		$form.find('[data-key]').each(function () {
			const key = $(this).attr('data-key');
			if (!values || values[key] === undefined || values[key] === null) {
				return; // keep the defaults rendered by the server
			}
			if (this.type === 'checkbox') {
				this.checked = truthy(values[key]);
			} else {
				$(this).val(values[key]);
			}
		});
	}

	ACP.init = function () {
		const $form = $('.topic-viewers-settings');
		const $i18n = $('#tv-i18n');

		function refresh() {
			updateCounts($form, $i18n);
			$form.find('#tv-cacheSeconds').prop('disabled', !$form.find('#tv-cacheEnabled').prop('checked'));
		}

		buildLists($form);
		listsToChecks($form);
		refresh();
		socket.emit('admin.settings.get', { hash: HASH }, (err, values) => {
			if (!err) {
				fill($form, values);
			}
			listsToChecks($form);
			refresh();
		});
		$form.on('change', 'input', refresh);

		$form.on('change', '.tv-cat', function () {
			const checked = this.checked;
			const $boxes = $(this).closest('[data-tv-list]').find('.tv-cat');
			descendants($boxes, this.value, []).forEach((el) => { el.checked = checked; });
			refresh();
		});

		$('[data-tv-clear-list]').on('click', function (ev) {
			ev.preventDefault();
			$form.find(`[data-tv-list="${$(this).attr('data-tv-clear-list')}"] input[type="checkbox"]`).prop('checked', false);
			refresh();
		});

		function save() {
			socket.emit('admin.settings.set', { hash: HASH, values: collect($form) }, (err) => {
				if (err) {
					return alerts.error(err);
				}
				alerts.success($i18n.attr('data-saved'));
			});
		}

		$('#save').on('click', save);
		require(['mousetrap'], (mousetrap) => {
			mousetrap.bind('ctrl+s', (ev) => {
				save();
				ev.preventDefault();
			});
		});

		// Import from NodeBB read tracking (background job, polled)
		const $importBtn = $('#tv-import-btn');
		const $importStatus = $('#tv-import-status');
		let pollTimer = null;
		function showImport(st) {
			let text = $i18n.attr('data-import-idle');
			if (st.error) {
				text = $i18n.attr('data-import-error');
			} else if (st.running) {
				text = $i18n.attr('data-import-running').replace('%1', st.done).replace('%2', st.total).replace('%3', st.added);
			} else if (st.finished) {
				text = $i18n.attr('data-import-done').replace('%1', st.added);
			}
			$importStatus.text(text);
			$importBtn.prop('disabled', !!st.running);
		}
		function pollImport() {
			clearTimeout(pollTimer);
			api.get('/plugins/topic-data/admin/import', {}).then((st) => {
				showImport(st);
				if (st.running) {
					pollTimer = setTimeout(pollImport, 3000);
				}
			}).catch(() => {});
		}
		pollImport();
		$importBtn.on('click', () => {
			bootbox.confirm($i18n.attr('data-import-confirm'), (ok) => {
				if (!ok) {
					return;
				}
				api.post('/plugins/topic-data/admin/import', {}).then((st) => {
					showImport(st);
					pollTimer = setTimeout(pollImport, 3000);
				}).catch(alerts.error);
			});
		});

		$('#tv-export-btn').on('click', () => {
			const tid = parseInt($('#tv-export-tid').val(), 10);
			if (!(tid > 0)) {
				return alerts.error($i18n.attr('data-invalid'));
			}
			const type = $('#tv-export-type').val();
			window.location.href = `${config.relative_path}/api/v3/plugins/topic-data/admin/export/${tid}?type=${encodeURIComponent(type)}`;
		});

		$('[data-tv-clear]').on('click', function () {
			const scope = $(this).attr('data-tv-clear');
			const data = { scope };
			if (scope === 'topic') {
				data.tid = parseInt($('#tv-clear-tid').val(), 10);
				if (!(data.tid > 0)) {
					return alerts.error($i18n.attr('data-invalid'));
				}
			} else if (scope === 'user') {
				data.uid = parseInt($('#tv-clear-uid').val(), 10);
				if (!(data.uid > 0)) {
					return alerts.error($i18n.attr('data-invalid'));
				}
			}
			bootbox.confirm($i18n.attr('data-confirm'), (ok) => {
				if (!ok) {
					return;
				}
				api.post('/plugins/topic-data/admin/clear', data)
					.then(() => alerts.success($i18n.attr('data-done')))
					.catch(alerts.error);
			});
		});
	};

	return ACP;
});
