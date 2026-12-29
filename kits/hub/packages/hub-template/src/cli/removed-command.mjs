/** `sync` and `check`, which 0.7.0 removed: they only explain what to do instead. */
export class RemovedCommand {
    run() {
        console.error(`hub-template no longer copies the sign-in code into netlify/lib/hub/: the hub imports it from @miragon/hub-template.
Follow "Moving a hub off netlify/lib/hub" in the README of @miragon/hub-template:
https://github.com/Miragon/brand-toolbox/tree/main/kits/hub/packages/hub-template#moving-a-hub-off-netlifylibhub`);
        return 1;
    }
}
