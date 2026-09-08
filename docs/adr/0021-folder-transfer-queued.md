# Folder transfers run on a server queue, not a browser batch loop

**Folder offload**, **folder onload**, and entire-library **library offload** are a **folder transfer**: the browser enqueues work and can close. Residence (when it changes) flips at enqueue; the affected rows lock (no delete, rename, or another transfer; upload, assign, and New subfolder still allowed). One transfer on the site at a time. Cancel stops remaining members without rollback; retry is the same action (skip already mapped). Failures skip and the job continues. Progress is a folder-row badge plus a persistent notice on Media Library / Folders settings. Offload selection stays the existing REST batch walker.

Action Scheduler lives in `wpchill-folders` (and is used when `as_enqueue_async_action` already exists). Folders does not import Modula’s copy. We rejected keeping the Media Library tab open as the pager, putting the queue in the Modula host, and WP-Cron-only.

**Considered options:** browser `runLibraryOffloadBatches` for folder moves; jobs in Modula with Folders as a single-attachment helper; WP-Cron without Action Scheduler.
