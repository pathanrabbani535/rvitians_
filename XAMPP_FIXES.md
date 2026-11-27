# RVITians — XAMPP Fixes & Modified Files Log

All changes below were implemented and verified on `D:\rvitians` (`D:\xampp\htdocs\rvitians`).

---

## Modified & Added Files

### 1. PHP API & Repository Layer
- **[php/includes/cc_adapter.php](file:///d:/rvitians/php/includes/cc_adapter.php)** *(New)*
  - Added full bidirectional adapter mapping MySQL PDO rows to TypeScript contracts (`CcOverviewData` with `awaitingTriage`, `inDevelopmentProjects`, `trendDays`, `actionQueue`, `requestBreakdown`, `recruitmentBreakdown`; `CcInquiryRecord`, `ProjectRequestRecord`, `CcActiveProject`, `CcCareerRecord`, `CcPosition`, `CcPortfolioItem`, `CcServiceItem`, `CcFaqItem`, `CcCompanyInfo`, `CcTalksyConfig`, `CcAdminUser`, `CcAuditLog`, `CcNotification`, `SocialLinkItem`).
- **[php/includes/repo_vanguard_products.php](file:///d:/rvitians/php/includes/repo_vanguard_products.php)** *(Fixed)*
  - Replaced undefined `rvit_audit_log()` calls with `rvit_log_activity()`.
  - Fixed `rvit_repo_create_vanguard_member()` null `status` default (`'active'`).
  - Aligned `rvit_repo_list_products()`, `rvit_repo_create_product()`, `rvit_repo_update_product()` with `CcProductItem` (`availabilityNote`, `deploymentApproach`, `active`/`beta`/`roadmap`).
  - Aligned `rvit_repo_get_system_settings()` and `rvit_repo_update_system_settings()` with `CcSystemSettings` (`siteTitle`, `defaultPageSize`, `emailNotifications`, `enableClientPortal`, `acceptNewRequests`, `lastBackupAt`).
  - Normalized `filterGroup` and added `summary`, `classification`, `problemContext`, `technicalImplementation`, `teamMembers` in `rvit_repo_get_portfolio_public()`.
- **[php/includes/repository.php](file:///d:/rvitians/php/includes/repository.php)** *(Updated)*
  - Included `cc_adapter.php`.
- **[php/api/v2_router.php](file:///d:/rvitians/php/api/v2_router.php)** *(Fixed & Completed)*
  - Fixed permission check (`rvit_user_can()` instead of undefined `rvit_user_has_permission()`).
  - Fixed all repository calls (`rvit_validate_submission`, `rvit_repo_create_project_request`, `rvit_repo_post_request_message`, `rvit_repo_triage_request`, `rvit_repo_list_activity_logs`, `rvit_auth_change_password`, `rvit_repo_generate_backup_sql`, `rvit_repo_generate_backup_json`, `rvit_repo_verify_backup_json`, `rvit_repo_export_csv`).
  - Enforced explicit HTTP `405 Method Not Allowed` checks on all endpoints.
  - Added `/api/rvit/request/messages`, `/api/rvit/developer/requests`, `/api/rvit/developer/inquiries`.
  - Implemented `promoteToActive` in `PATCH /api/rvit/cc/requests/:ref`.
  - Implemented milestone cycling/creation, updates, file attachment & confidentiality toggling in `PATCH /api/rvit/cc/projects/:id`.
  - Added rate limiting and multi-turn `history` forwarding in `POST /api/rvit/chat`, plus `requiredEnvVars` and `configured` status in `GET /api/rvit/talksy/status`.
  - Handled `newPassphrase` rotation alongside `currentPassword` + `newPassword` in `POST /api/rvit/cc/password`.

### 2. Apache & Entry Security
- **[.htaccess](file:///d:/rvitians/.htaccess)** *(Updated)*
  - Preserved `/rvitians/` subdirectory clean URL routing, `/assets/*` → `public/assets/*` mapping, `Authorization` header forwarding, and private file/directory blocks.
- **[php/.htaccess](file:///d:/rvitians/php/.htaccess)** *(Updated)*
  - Added explicit `403 Forbidden` blocks for `php/config.php`, `php/router.php`, and `php/api/v2_router.php` so direct requests cannot bypass the front controller.
- **[index.php](file:///d:/rvitians/index.php)** *(Verified)*
  - Dynamic `/rvitians` base-path detection, per-route SEO meta, `robots.txt`, `sitemap.xml`, HTTP `404` status + `__RVIT_NOT_FOUND__` flag, and `dist/.vite/manifest.json` loader.

### 3. Frontend Base-Path & Build Fixes
- **[src/utils/basePath.ts](file:///d:/rvitians/src/utils/basePath.ts)** *(Fixed)*
  - Updated `withBasePath()` to leave `./` and `../` relative Vite asset imports untouched.
- **[src/data/siteData.ts](file:///d:/rvitians/src/data/siteData.ts)** *(Updated)*
  - Added `smart-agriculture` and `cyber-threat` keyword matching in `resolvePortfolioImage()`, `getPortfolioMediaFrame()`, and `getPortfolioOverlayFrame()`.
- **[src/components/command-center/OperationsViews.tsx](file:///d:/rvitians/src/components/command-center/OperationsViews.tsx)** *(Fixed)*
  - Wrapped CSV export URL in `withBasePath()`.
- **[src/components/command-center/SystemViews.tsx](file:///d:/rvitians/src/components/command-center/SystemViews.tsx)** *(Fixed)*
  - Wrapped backup export URLs in `withBasePath()`.
- **[src/pages/ChatBoardPage.tsx](file:///d:/rvitians/src/pages/ChatBoardPage.tsx)** *(Updated)*
  - Added `/api/rvit/talksy/status` check on mount to display a clear notice when external AI keys (`GEMINI_API_KEY` or `OPENROUTER_API_KEY`) are not configured or when Talksy is in maintenance mode.
- **Rebuilt Production Assets (`dist/`):**
  - Ran `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) cleanly with 0 errors.

