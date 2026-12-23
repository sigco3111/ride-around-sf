// The localized build does not send analytics or ride logs.
type Facts = Record<string, unknown>;
export function note(_name: string, _facts?: Facts) {}
