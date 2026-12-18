// Ends the session: POST (or GET) /api/logout. See @miragon/hub-template/logout.
import hub from "../../hub.config.mjs";
import { createLogout } from "@miragon/hub-template/logout";

export default createLogout(hub);
