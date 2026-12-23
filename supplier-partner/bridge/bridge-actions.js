import { registerActions as registerSiteActions } from "../site-actions.js";

class BridgeActions {
  static CALLERS = ["https://jauresdago88-commits.github.io"];

  static registerActions(actions) {
    registerSiteActions({
      register: (definition) => actions.register({
        ...definition,
        availability: "bridge",
        callerOrigins: BridgeActions.CALLERS,
      }),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
