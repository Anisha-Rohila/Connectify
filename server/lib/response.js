// Consistent response helpers: every response has { success, message?, ...data }.

export const ok = (res, data = {}, status = 200) =>
    res.status(status).json({ success: true, ...data });

export const fail = (res, status, message, errors) =>
    res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });

/** Logs the real error server-side and returns a generic 500 to the client. */
export const serverError = (res, error, context = "") => {
    console.error(`[error]${context ? " " + context : ""}:`, error?.message || error);
    return fail(res, 500, "Something went wrong. Please try again.");
};
