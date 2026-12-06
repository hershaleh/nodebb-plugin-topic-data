<style>
	.topic-viewers-settings summary { list-style: none; cursor: pointer; }
	.topic-viewers-settings summary::-webkit-details-marker { display: none; }
	.topic-viewers-settings details[open] > summary .tv-chev { transform: rotate(180deg); }
	.topic-viewers-settings .tv-chev { transition: transform .15s; }
	.topic-viewers-settings .tv-setting:last-of-type { border-bottom: 0 !important; }
</style>

<div class="acp-page-container">
	<!-- IMPORT admin/partials/settings/header.tpl -->

	<div class="row m-0">
		<div id="spy-container" class="col-12 col-md-8 px-0 mb-4" tabindex="0">
			<div id="tv-i18n" class="d-none" data-saved="{strings.admin_saved}" data-confirm="{strings.admin_clear_confirm}" data-done="{strings.admin_clear_done}" data-invalid="{strings.admin_clear_invalid}" data-import-confirm="{strings.admin_import_confirm}" data-import-running="{strings.admin_import_running}" data-import-done="{strings.admin_import_done}" data-import-error="{strings.admin_import_error}" data-import-idle="{strings.admin_import_idle}" data-all="{strings.admin_all}" data-everyone="{strings.admin_everyone}" data-none="{strings.admin_none}" data-selected="{strings.admin_selected}"></div>

			<script type="text/html" id="tv-cat-tpl">{{{ each categories }}}<label class="d-flex align-items-center gap-2 mb-1" style="margin-inline-start:{./indent}px"><input class="form-check-input mt-0 tv-cat" type="checkbox" value="{./cid}" data-parent="{./parentCid}"><span class="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0" style="width:24px;height:24px;background-color:{./bgColor};color:{./color}"><i class="fa fa-fw {./icon}"></i></span><span>{./name}</span></label>{{{ end }}}</script>
			<script type="text/html" id="tv-grp-tpl">{{{ each groups }}}<label class="d-flex align-items-center gap-2 mb-1"><input class="form-check-input mt-0" type="checkbox" value="{./name}"><span>{./name}</span></label>{{{ end }}}</script>

			<form role="form" class="topic-viewers-settings mt-3">
				<div id="general" class="mb-5">
					<h5 class="fw-bold tracking-tight settings-header">{strings.admin_section_general}</h5>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_votesClick}</div><div class="text-muted small">{strings.admin_votesClick_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-votesClick" data-key="votesClick" aria-label="{strings.admin_votesClick}" {{{ if settings.votesClick }}}checked{{{ end }}}></div></div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_performance}</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_cacheEnabled}</div><div class="text-muted small">{strings.admin_cacheEnabled_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-cacheEnabled" data-key="cacheEnabled" aria-label="{strings.admin_cacheEnabled}" {{{ if settings.cacheEnabled }}}checked{{{ end }}}></div></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_cacheSeconds}</div><div class="text-muted small">{strings.admin_cacheSeconds_help}</div></div>
						<div class="flex-shrink-0"><input id="tv-cacheSeconds" type="number" min="5" max="600" class="form-control form-control-sm" style="width:110px" data-key="cacheSeconds" value="{settings.cacheSeconds}"></div>
					</div>
					<details class="mt-4">
						<summary class="text-muted small fw-semibold">{strings.admin_sub_advanced}</summary>
						<p class="text-muted small mt-2 mb-1">{strings.admin_selector_help}</p>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_selector_views}</div></div>
						<div class="flex-shrink-0"><input id="tv-viewsSelector" type="text" class="form-control form-control-sm" style="width:200px" dir="ltr" data-key="viewsSelector" value="{settings.viewsSelector}" placeholder=".my-badge"></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_selector_followers}</div></div>
						<div class="flex-shrink-0"><input id="tv-followersSelector" type="text" class="form-control form-control-sm" style="width:200px" dir="ltr" data-key="followersSelector" value="{settings.followersSelector}" placeholder=".my-badge"></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_selector_authors}</div></div>
						<div class="flex-shrink-0"><input id="tv-authorsSelector" type="text" class="form-control form-control-sm" style="width:200px" dir="ltr" data-key="authorsSelector" value="{settings.authorsSelector}" placeholder=".my-badge"></div>
					</div>
					</details>
				</div>

				<div id="viewers" class="mb-5">
					<h5 class="fw-bold tracking-tight settings-header">{strings.admin_section_viewers}</h5>
					<div class="alert alert-warning mb-0 rounded-bottom-0">{strings.admin_notice}</div>
					<div class="border border-top-0 rounded-bottom p-3 mb-3">
						<div class="fw-semibold">{strings.admin_sub_import}</div>
						<div class="text-muted small mb-2">{strings.admin_import_help}</div>
						<div class="d-flex align-items-center gap-3">
							<button type="button" id="tv-import-btn" class="btn btn-outline-primary btn-sm">{strings.admin_import_btn}</button>
							<span id="tv-import-status" class="text-muted small"></span>
						</div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_access}</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_enabled}</div><div class="text-muted small">{strings.admin_enabled_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-enabled" data-key="enabled" aria-label="{strings.admin_enabled}" {{{ if settings.enabled }}}checked{{{ end }}}></div></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_showGuests}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-showGuests" data-key="showGuests" aria-label="{strings.admin_showGuests}" {{{ if settings.showGuests }}}checked{{{ end }}}></div></div>
					</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_categories}</div><div class="text-muted small">{strings.admin_categories_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="allowedCategories" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-cats="allowedCategories" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="allowedCategories">{strings.admin_clearList}</a>
							<input type="hidden" data-key="allowedCategories" value="{settings.allowedCategories}">
						</div>
					</details>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_groups}</div><div class="text-muted small">{strings.admin_groups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="viewGroups" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="viewGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="viewGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="viewGroups" value="{settings.viewGroups}">
						</div>
					</details>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_recording}</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_excludeGroups}</div><div class="text-muted small">{strings.admin_excludeGroups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="excludeGroups" data-empty="none"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="excludeGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="excludeGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="excludeGroups" value="{settings.excludeGroups}">
						</div>
					</details>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_retention}</div><div class="text-muted small">{strings.admin_retention_help}</div></div>
						<div class="flex-shrink-0"><input id="tv-retentionDays" type="number" min="0" class="form-control form-control-sm" style="width:110px" data-key="retentionDays" value="{settings.retentionDays}"></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_maxUsers}</div><div class="text-muted small">{strings.admin_maxUsers_help}</div></div>
						<div class="flex-shrink-0"><input id="tv-maxUsers" type="number" min="1" max="100000" class="form-control form-control-sm" style="width:110px" data-key="maxUsers" value="{settings.maxUsers}"></div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_privacy}</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_invisible}</div><div class="text-muted small">{strings.admin_invisible_help}</div></div>
						<div class="flex-shrink-0"><select id="tv-invisible" class="form-select form-select-sm" style="width:190px" data-key="invisibleBehavior">
							<option value="show" {{{ if settings.invisibleShow }}}selected{{{ end }}}>{strings.admin_invisible_show}</option>
							<option value="hide" {{{ if settings.invisibleHide }}}selected{{{ end }}}>{strings.admin_invisible_hide}</option>
						</select></div>
					</div>
										<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_viewersHideAll}</div><div class="text-muted small">{strings.admin_hideAll_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-viewersHideAll" data-key="viewersHideAll" aria-label="{strings.admin_viewersHideAll}" {{{ if settings.viewersHideAll }}}checked{{{ end }}}></div></div>
					</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_viewersHideGroups}</div><div class="text-muted small">{strings.admin_hideGroups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="viewersHideGroups" data-empty="none" data-tv-all="viewersHideAll"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="viewersHideGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="viewersHideGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="viewersHideGroups" value="{settings.viewersHideGroups}">
						</div>
					</details>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_viewersPlaceholder}</div><div class="text-muted small">{strings.admin_viewersPlaceholder_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-viewersPlaceholder" data-key="viewersPlaceholder" aria-label="{strings.admin_viewersPlaceholder}" {{{ if settings.viewersPlaceholder }}}checked{{{ end }}}></div></div>
					</div>
				</div>

				<div id="followers" class="mb-5">
					<h5 class="fw-bold tracking-tight settings-header">{strings.admin_section_followers}</h5>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_followersEnabled}</div><div class="text-muted small">{strings.admin_followersEnabled_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-followersEnabled" data-key="followersEnabled" aria-label="{strings.admin_followersEnabled}" {{{ if settings.followersEnabled }}}checked{{{ end }}}></div></div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_access}</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_categories}</div><div class="text-muted small">{strings.admin_categories_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="followersCategories" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-cats="followersCategories" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="followersCategories">{strings.admin_clearList}</a>
							<input type="hidden" data-key="followersCategories" value="{settings.followersCategories}">
						</div>
					</details>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_groups}</div><div class="text-muted small">{strings.admin_groups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="followersGroups" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="followersGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="followersGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="followersGroups" value="{settings.followersGroups}">
						</div>
					</details>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_privacy}</div>
										<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_followersHideAll}</div><div class="text-muted small">{strings.admin_hideAll_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-followersHideAll" data-key="followersHideAll" aria-label="{strings.admin_followersHideAll}" {{{ if settings.followersHideAll }}}checked{{{ end }}}></div></div>
					</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_followersHideGroups}</div><div class="text-muted small">{strings.admin_hideGroups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="followersHideGroups" data-empty="none" data-tv-all="followersHideAll"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="followersHideGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="followersHideGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="followersHideGroups" value="{settings.followersHideGroups}">
						</div>
					</details>
				</div>

				<div id="authors" class="mb-5">
					<h5 class="fw-bold tracking-tight settings-header">{strings.admin_section_authors}</h5>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_authorsEnabled}</div><div class="text-muted small">{strings.admin_authorsEnabled_help}</div></div>
						<div class="flex-shrink-0"><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="tv-authorsEnabled" data-key="authorsEnabled" aria-label="{strings.admin_authorsEnabled}" {{{ if settings.authorsEnabled }}}checked{{{ end }}}></div></div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_access}</div>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_categories}</div><div class="text-muted small">{strings.admin_categories_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="authorsCategories" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-cats="authorsCategories" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="authorsCategories">{strings.admin_clearList}</a>
							<input type="hidden" data-key="authorsCategories" value="{settings.authorsCategories}">
						</div>
					</details>
					<details class="tv-setting border-bottom py-2">
						<summary class="d-flex justify-content-between align-items-center gap-3">
							<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_groups}</div><div class="text-muted small">{strings.admin_groups_help}</div></div>
							<span class="badge text-bg-light border fw-normal" data-tv-count="authorsGroups" data-empty="all"></span>
							<i class="fa fa-chevron-down text-muted small tv-chev"></i>
						</summary>
						<div class="mt-2">
							<div class="tv-checklist border rounded p-2 mb-1" data-tv-groups="authorsGroups" style="max-height:300px;overflow:auto"></div>
							<a href="#" class="small" data-tv-clear-list="authorsGroups">{strings.admin_clearList}</a>
							<input type="hidden" data-key="authorsGroups" value="{settings.authorsGroups}">
						</div>
					</details>
				</div>

				<div id="tools" class="mb-5">
					<h5 class="fw-bold tracking-tight settings-header">{strings.admin_section_tools}</h5>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_export}</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_sub_export}</div><div class="text-muted small">{strings.admin_export_help}</div></div>
						<div class="flex-shrink-0"><div class="input-group input-group-sm" style="width:380px;max-width:100%">
							<input id="tv-export-tid" type="number" min="1" class="form-control" placeholder="{strings.admin_clear_tid}">
							<select id="tv-export-type" class="form-select" style="max-width:120px">
								<option value="viewers">{strings.admin_section_viewers}</option>
								<option value="followers">{strings.admin_section_followers}</option>
								<option value="authors">{strings.admin_section_authors}</option>
							</select>
							<button type="button" class="btn btn-outline-primary" id="tv-export-btn">{strings.admin_export_btn}</button>
						</div></div>
					</div>
					<div class="text-uppercase text-muted small fw-semibold mt-4 mb-1">{strings.admin_sub_delete}</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_clear_topic}</div></div>
						<div class="flex-shrink-0"><div class="input-group input-group-sm" style="width:380px;max-width:100%"><input id="tv-clear-tid" type="number" min="1" class="form-control" placeholder="{strings.admin_clear_tid}"><button type="button" class="btn btn-outline-danger" data-tv-clear="topic">{strings.admin_clear_topic}</button></div></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_clear_user}</div></div>
						<div class="flex-shrink-0"><div class="input-group input-group-sm" style="width:380px;max-width:100%"><input id="tv-clear-uid" type="number" min="1" class="form-control" placeholder="{strings.admin_clear_uid}"><button type="button" class="btn btn-outline-danger" data-tv-clear="user">{strings.admin_clear_user}</button></div></div>
					</div>
					<div class="tv-setting d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
						<div class="flex-grow-1"><div class="fw-semibold">{strings.admin_clear_all}</div><div class="text-muted small">{strings.admin_tools_help}</div></div>
						<div class="flex-shrink-0"><button type="button" class="btn btn-danger btn-sm" data-tv-clear="all">{strings.admin_clear_all}</button></div>
					</div>
				</div>

			</form>
		</div>

		<!-- IMPORT admin/partials/settings/toc.tpl -->
	</div>
</div>
