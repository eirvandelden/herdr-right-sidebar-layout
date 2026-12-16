// Stub of the herdr host module: every export throws, because no test renders a clone.
const host = (name) => () => {
  throw new Error(`host module herdr.${name} called in a node test`);
};

export const panes = host("panes");
export const props = host("props");
export const run = host("run");
export const theme = host("theme");
export const home = host("home");
export const layout = host("layout");
