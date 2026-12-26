// The page a signed-out visitor wanted to open, for example from an invitation email.
// Kept for this browser tab only, until they have signed in.
const KEY = "returnPage";

export const rememberPage = () => sessionStorage.setItem(KEY, window.location.pathname + window.location.search);
export const getRememberedPage = () => sessionStorage.getItem(KEY);
export const forgetPage = () => sessionStorage.removeItem(KEY);
