# Modula abilities own request recovery and reject stale writes

External callers can lose responses or race with a human editing Modula; current
callbacks and WordPress ability annotations do not prevent duplicate effects or
lost updates. The ability contract therefore requires recoverable request
outcomes, retained terminal transfer results, and rejection of stale mutations,
instead of relying on each assistant to infer whether it is safe to retry.
Uncertain external effects remain explicitly uncertain rather than being
automatically repeated; batches report results per target without promising a
transaction across objects or external services.

Recovery outcomes are retained for 30 days without secrets or image-byte copies.
Expired requests are reported as expired instead of becoming new executions
when their result record is cleaned up.
