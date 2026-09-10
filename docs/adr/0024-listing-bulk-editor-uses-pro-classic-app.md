# Listing Bulk Editor opens the Pro classic app for every gallery

The gallery listing restores a per-gallery Bulk Editor action (images only; never albums). It opens the existing Pro classic bulk-editor in list mode (`galleryId` only), for both classic and Beta galleries. The takeover’s separate bulk-edit UI stays the in-editor path for Beta. Rejected: listing opens only for classic, navigating into the takeover to auto-open v2 bulk edit, and multi-select of listing rows. Classic `modulaImages` REST still updates Beta galleries; Meta_Sync preserves embedded v2 rows.
