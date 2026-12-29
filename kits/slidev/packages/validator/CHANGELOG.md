# Changelog

## [0.13.0](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.12.2...slidev-validator-v0.13.0) (2026-12-29)


### Features

* **slidev-validator:** report resources a slide shows but the deck does not serve ([#486](https://github.com/Miragon/brand-toolbox/issues/486)) ([ff98360](https://github.com/Miragon/brand-toolbox/commit/ff98360cdb40b155a9795e22ffcde924379547a9))


### Bug Fixes

* **deps:** bump the npm group with 4 updates ([#500](https://github.com/Miragon/brand-toolbox/issues/500)) ([077966f](https://github.com/Miragon/brand-toolbox/commit/077966fb9a816b12647c4a973faf70c7d9989ccd))
* **slidev-validator:** wait for every slide to be preloaded before measuring ([#489](https://github.com/Miragon/brand-toolbox/issues/489)) ([841d3f7](https://github.com/Miragon/brand-toolbox/commit/841d3f7bb50ea7957ee27f075d645505f91f0cde))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <4 to >=3.0.4

## [0.12.2](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.12.1...slidev-validator-v0.12.2) (2026-12-29)


### Bug Fixes

* **deps:** bump the npm group with 9 updates ([#473](https://github.com/Miragon/brand-toolbox/issues/473)) ([afd6917](https://github.com/Miragon/brand-toolbox/commit/afd691741e1eef6f61a636db69ac19a7f32c38d1))
* **slidev-validator:** hold endless animations at their start while measuring ([#480](https://github.com/Miragon/brand-toolbox/issues/480)) ([b73f7aa](https://github.com/Miragon/brand-toolbox/commit/b73f7aaba2be7f86dd240ff35afd53c4b62162b2))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <4 to >=3.0.3

## [0.12.1](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.12.0...slidev-validator-v0.12.1) (2026-12-23)


### Bug Fixes

* **slidev-validator:** give both windows the same stylesheets before comparing them ([#458](https://github.com/Miragon/brand-toolbox/issues/458)) ([ebca180](https://github.com/Miragon/brand-toolbox/commit/ebca18036b150ad7a1f3d24ed703195ee9816ad3))

## [0.12.0](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.11.2...slidev-validator-v0.12.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* the packages and the projects they scaffold require Node 26 or newer. Customer pages must copy the updated netlify.toml.

### Features

* require Node 26 everywhere ([#451](https://github.com/Miragon/brand-toolbox/issues/451)) ([48f5558](https://github.com/Miragon/brand-toolbox/commit/48f55589b49bdecc9ba778aa584b43a9d25ab384))
* **slidev-validator:** lint every BPMN and DMN model of a deck ([#448](https://github.com/Miragon/brand-toolbox/issues/448)) ([914d8fe](https://github.com/Miragon/brand-toolbox/commit/914d8febe27d960105adb219e8f9c35e77d8546e))
* **validator:** limit window-tabs to the tabs: schema check ([#277](https://github.com/Miragon/brand-toolbox/issues/277)) ([e068833](https://github.com/Miragon/brand-toolbox/commit/e068833ed9ba79440291a7197d2a9a2b99cde791))


### Bug Fixes

* **deps:** bump the npm group with 8 updates ([#443](https://github.com/Miragon/brand-toolbox/issues/443)) ([f8339f9](https://github.com/Miragon/brand-toolbox/commit/f8339f9994302d753ae7569c4049c5ffe271e85a))
* **slidev-validator:** allow slidev-toolkit 3 as peer ([#453](https://github.com/Miragon/brand-toolbox/issues/453)) ([87ae474](https://github.com/Miragon/brand-toolbox/commit/87ae474f5b250203e2706a23dd037783a2de370c))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <4 to >=3.0.0

## [0.11.2](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.11.1...slidev-validator-v0.11.2) (2026-12-18)


### Bug Fixes

* **slidev-validator:** don't count shapes an SVG clips as overflowing content ([#427](https://github.com/Miragon/brand-toolbox/issues/427)) ([b7269e9](https://github.com/Miragon/brand-toolbox/commit/b7269e95bdd8547b724ff9d184a366eaf3c98a33)), refs [#410](https://github.com/Miragon/brand-toolbox/issues/410)

## [0.11.1](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.11.0...slidev-validator-v0.11.1) (2026-12-18)


### Bug Fixes

* **slidev-validator:** measure a slide only once its transitions are over ([#417](https://github.com/Miragon/brand-toolbox/issues/417)) ([a13be9c](https://github.com/Miragon/brand-toolbox/commit/a13be9c13992ac330282e5da924849d22134aba7)), refs [#407](https://github.com/Miragon/brand-toolbox/issues/407)

## [0.11.0](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.10.2...slidev-validator-v0.11.0) (2026-12-17)


### Features

* **slidev-toolkit:** choose a cover background and clean up the brand mesh ([#408](https://github.com/Miragon/brand-toolbox/issues/408)) ([e729372](https://github.com/Miragon/brand-toolbox/commit/e7293725a7f71da455b0298f31fbd018e21d7530))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.13.0

## [0.10.2](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.10.1...slidev-validator-v0.10.2) (2026-12-16)


### Bug Fixes

* **slidev-validator:** measure a slide only once its content has loaded ([#398](https://github.com/Miragon/brand-toolbox/issues/398)) ([39897fb](https://github.com/Miragon/brand-toolbox/commit/39897fbf53dffbe9c50af732621dee3e074f6306)), refs [#397](https://github.com/Miragon/brand-toolbox/issues/397)


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.11.0

## [0.10.1](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.10.0...slidev-validator-v0.10.1) (2026-12-15)


### Bug Fixes

* **deps:** bump the npm group with 10 updates ([#379](https://github.com/Miragon/brand-toolbox/issues/379)) ([1d7d600](https://github.com/Miragon/brand-toolbox/commit/1d7d6002ee8ca1608adb1aca76a488cedd836a99))
* **slidev-validator:** stop the whole Slidev server so the port is free afterwards ([#384](https://github.com/Miragon/brand-toolbox/issues/384)) ([39bf6fd](https://github.com/Miragon/brand-toolbox/commit/39bf6fd5cfdc020716abc24883cb1e527909cf0f)), refs [#375](https://github.com/Miragon/brand-toolbox/issues/375)


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.10.1

## [0.10.0](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.9.4...slidev-validator-v0.10.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **slidev-validator:** fail a slide that changes with the window size ([#367](https://github.com/Miragon/brand-toolbox/issues/367))

### Features

* **slidev-validator:** fail a slide that changes with the window size ([#367](https://github.com/Miragon/brand-toolbox/issues/367)) ([55b5003](https://github.com/Miragon/brand-toolbox/commit/55b50031c3694a155e5ecfb7b885f33eb28e1b21))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.9.1

## [0.9.4](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.9.3...slidev-validator-v0.9.4) (2026-12-07)


### Bug Fixes

* **slidev-validator:** measure a slide only once it has stopped moving ([#363](https://github.com/Miragon/brand-toolbox/issues/363)) ([a4dd34b](https://github.com/Miragon/brand-toolbox/commit/a4dd34b825d7e7b524ab7c4502005762583ffaf1))

## [0.9.3](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.9.2...slidev-validator-v0.9.3) (2026-12-07)


### Bug Fixes

* **deps:** bump the npm group with 5 updates ([#361](https://github.com/Miragon/brand-toolbox/issues/361)) ([6061642](https://github.com/Miragon/brand-toolbox/commit/606164292776f2b443d68927382f86da6083d94e))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.9.0

## [0.9.2](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.9.1...slidev-validator-v0.9.2) (2026-12-02)


### Bug Fixes

* **slidev-toolkit:** keep a full-width footer band clear on every layout ([#343](https://github.com/Miragon/brand-toolbox/issues/343)) ([258c69a](https://github.com/Miragon/brand-toolbox/commit/258c69aa58e351d352d32c8b6af5912671f7ae4e))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.8.1

## [0.9.1](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.9.0...slidev-validator-v0.9.1) (2026-11-30)


### Bug Fixes

* **deps:** bump the npm group with 6 updates ([#331](https://github.com/Miragon/brand-toolbox/issues/331)) ([64829b1](https://github.com/Miragon/brand-toolbox/commit/64829b18108f7dbd0d394772fb69d70b7250da63))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.6.1

## [0.9.0](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.8.4...slidev-validator-v0.9.0) (2026-11-23)


### Features

* **toolkit:** add a dark mode with diagrams that follow it ([#286](https://github.com/Miragon/brand-toolbox/issues/286)) ([6e63bac](https://github.com/Miragon/brand-toolbox/commit/6e63bac063cfa59b60a08635993286e35ae30fa1))


### Bug Fixes

* **deps:** bump the npm group with 4 updates ([#313](https://github.com/Miragon/brand-toolbox/issues/313)) ([09a17a9](https://github.com/Miragon/brand-toolbox/commit/09a17a95ed4220f4cf88c1b90dd26240048da19e))
* **slidev-toolkit:** take brand colours from the generated tokens.json export ([#317](https://github.com/Miragon/brand-toolbox/issues/317)) ([22fea64](https://github.com/Miragon/brand-toolbox/commit/22fea6484ed7081f57f5dc6cd6cb810eb9f8ead4)), closes [#315](https://github.com/Miragon/brand-toolbox/issues/315)


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.2.0

## [0.8.4](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.8.3...slidev-validator-v0.8.4) (2026-11-19)


### Bug Fixes

* require the Node versions the decks and docs sites actually need ([#305](https://github.com/Miragon/brand-toolbox/issues/305)) ([fc0cca2](https://github.com/Miragon/brand-toolbox/commit/fc0cca2480c6d505280f4097b11b01f52b37f227))

## [0.8.3](https://github.com/Miragon/brand-toolbox/compare/slidev-validator-v0.8.2...slidev-validator-v0.8.3) (2026-11-19)


### Bug Fixes

* point every package at the renamed repository Miragon/brand-packages ([#292](https://github.com/Miragon/brand-toolbox/issues/292)) ([ed1249c](https://github.com/Miragon/brand-toolbox/commit/ed1249c9a1e7e3e861eff5beb5b220cd5df284fa))
* point every package at the renamed repository Miragon/brand-toolbox ([#294](https://github.com/Miragon/brand-toolbox/issues/294)) ([636b225](https://github.com/Miragon/brand-toolbox/commit/636b2258e52c925df113e4e1ba0a21a6d9b4488c))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=2.0.0 <3 to >=2.1.1

## [0.8.2](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.8.1...slidev-validator-v0.8.2) (2026-11-14)


### Bug Fixes

* **validator:** ignore build output in deck/dist ([#279](https://github.com/Miragon/slidev-deck-template/issues/279)) ([8dcc508](https://github.com/Miragon/slidev-deck-template/commit/8dcc5081152968553a60ff3d13d9e7e79e64a48e)), closes [#278](https://github.com/Miragon/slidev-deck-template/issues/278)

## [0.8.1](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.8.0...slidev-validator-v0.8.1) (2026-11-14)


### Bug Fixes

* **validator:** require toolkit 2 as peer, since window-tabs rejects the 1.x code layout ([#275](https://github.com/Miragon/slidev-deck-template/issues/275)) ([da6eb26](https://github.com/Miragon/slidev-deck-template/commit/da6eb26f1de23e71993c8beed20ab9ad58a3280a))

## [0.8.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.7.1...slidev-validator-v0.8.0) (2026-11-14)


### ⚠ BREAKING CHANGES

* **slidev-toolkit:** `layout: code` is now `layout: window`. `files:`, `icons:`, `tabIcon:` and the slide-wide `lang:` are removed; use `tabs:` instead. See MIGRATION.md.

### Features

* **slidev-toolkit:** rename the code layout to window with per-tab captions ([#274](https://github.com/Miragon/slidev-deck-template/issues/274)) ([a3db70f](https://github.com/Miragon/slidev-deck-template/commit/a3db70fbb43d6e743070e9a66a5737d04d4aa81e))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <3 to >=2.0.0

## [0.7.1](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.7.0...slidev-validator-v0.7.1) (2026-11-12)


### Bug Fixes

* **deps:** accept version ranges for peers shared with decks ([#252](https://github.com/Miragon/slidev-deck-template/issues/252)) ([8caa62f](https://github.com/Miragon/slidev-deck-template/commit/8caa62fec179f333d532fbc8d0bb4af15d8c04de))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <2 to >=1.32.0

## [0.7.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.6.2...slidev-validator-v0.7.0) (2026-10-06)


### Features

* **deps:** update Slidev to 53.0.0 ([#180](https://github.com/Miragon/slidev-deck-template/issues/180)) ([c65ceaa](https://github.com/Miragon/slidev-deck-template/commit/c65ceaa07969fe233cc1d52cdc7b56783b90d795))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <2 to >=1.23.0

## [0.6.2](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.6.1...slidev-validator-v0.6.2) (2026-10-05)


### Bug Fixes

* loosen peer/dependency pinning so npm consumers can dedupe ([#158](https://github.com/Miragon/slidev-deck-template/issues/158)) ([1f17e0d](https://github.com/Miragon/slidev-deck-template/commit/1f17e0d76f77c9348d69ee010d167bb17880911e))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <2 to >=1.19.0

## [0.6.1](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.6.0...slidev-validator-v0.6.1) (2026-09-15)


### Bug Fixes

* **slidev-toolkit:** bring the template back in line with the Miragon CI ([#138](https://github.com/Miragon/slidev-deck-template/issues/138)) ([09f47d1](https://github.com/Miragon/slidev-deck-template/commit/09f47d1e50b781a72a702395ad473a1d88950e3c))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <2 to >=1.17.3

## [0.6.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.5.1...slidev-validator-v0.6.0) (2026-08-14)


### ⚠ BREAKING CHANGES

* **validator:** content-heading is a required, error-level rule; the tighter budgets can newly fail decks that were green under the old limits.

### Features

* **validator:** tighten content-heading budgets and cover all title-bearing layouts ([#125](https://github.com/Miragon/slidev-deck-template/issues/125)) ([f4fac07](https://github.com/Miragon/slidev-deck-template/commit/f4fac079f0c5bb65525dd6d817b74830d76e0343))

## [0.5.1](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.5.0...slidev-validator-v0.5.1) (2026-08-13)


### Bug Fixes

* **validator:** overlay-safe-area ignores decorative aria-hidden / pointer-events:none layers ([#121](https://github.com/Miragon/slidev-deck-template/issues/121)) ([f9c1bb7](https://github.com/Miragon/slidev-deck-template/commit/f9c1bb71f181f5379fbf81f3aea50db79d5c7ad7))

## [0.5.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.4.0...slidev-validator-v0.5.0) (2026-08-13)


### Features

* **validator:** add `rules` command to list the rule catalog ([#119](https://github.com/Miragon/slidev-deck-template/issues/119)) ([96f792f](https://github.com/Miragon/slidev-deck-template/commit/96f792f2a6657d6aef370a4006e277ef1de571e4))

## [0.4.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.3.0...slidev-validator-v0.4.0) (2026-08-13)


### Features

* **validator:** sanctioned-layout accepts deck-local deck/layouts/*.vue ([#116](https://github.com/Miragon/slidev-deck-template/issues/116)) ([44c2973](https://github.com/Miragon/slidev-deck-template/commit/44c2973ee3b5b6c7206a33c9186879ef323f9aae))

## [0.3.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.2.0...slidev-validator-v0.3.0) (2026-08-13)


### Features

* **validator:** structure-agnostic source discovery for nested decks ([#114](https://github.com/Miragon/slidev-deck-template/issues/114)) ([f5abbdf](https://github.com/Miragon/slidev-deck-template/commit/f5abbdf915c25d84155ec4cb5c5ad82efaf97c9c))

## [0.2.0](https://github.com/Miragon/slidev-deck-template/compare/slidev-validator-v0.1.0...slidev-validator-v0.2.0) (2026-08-13)


### Features

* **validator:** extract guardrails into versioned @miragon/slidev-validator package ([#113](https://github.com/Miragon/slidev-deck-template/issues/113)) ([0255577](https://github.com/Miragon/slidev-deck-template/commit/02555777d48c46382f9524a5ce32f7e41ec9a1c0))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @miragon/slidev-toolkit bumped from >=1.15.0 <2 to >=1.16.0
