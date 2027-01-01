# One island game and the making of Limehouse

**Website publication · 1 January 2027 · approved by Nils Johansson**

A visitor can now [play After the Rain](/after-the-rain/), [hear the cast and find the shop](/animation-studio/after-the-rain/) or [go behind the Limehouse films](/animation-studio/limehouse/). Nils requested publication of Limehouse and all After the Rain changes. Use fast-forwards to the four Pages repositories. Keep the existing GitHub Releases and source archives intact.

## Polly, off duty

Nils confirmed [The Hound and Hen](https://youtu.be/f1OJ4aRVqks?is=KeTwnsbxSzfcMPdm) is out and supplied this link. The [cover and screening room](../animation-studio/limehouse/index.html) both use it. The screening room also links to the [studio channel](https://youtube.com/@johanssonanimationstudios) and the first two films. The Studio card, site search and two journal links now introduce the three-film feature. Preserve these links when editing the earlier posts.

The Q&A is an imagined conversation with Polly. Two new AI voice clips read her answers about Maggie at the bar and timing the cancan. Both have printed transcripts and work as direct MP3 links with scripting off. There is no film soundtrack in these clips.

The presenter portrait in the white studio T-shirt came from the studio’s Polly presenter render. The bar, passage and Sue images are development frames 6236, 0744 and 0030 from The Hound and Hen. The costume study and Thames lighting render also came from the studio’s Drive. The reaction and curtain call tests and the cancan rehearsal came from the Animation project’s B7 review of The Fog Never Gave Him Back. The gallery labels the rehearsal as an earlier cut. The site includes web copies only.

The content revision in the table follows the initial site build `cef2677682187a8d8069d9034c6a5d2d77424b57` and audit `30ba3d088d7aa7d660eed738177c9d47b66bd841`. The magazine passed six Chromium viewport checks including 320px, portrait and landscape. Both excerpts started, stopped and switched without overlap. The seven images loaded, gallery captions advanced with the keyboard and Escape closed the viewer. The homepage, Studio, guide, props and old paths passed again. The tests compared both third-film links with the address supplied by Nils. YouTube playback could not be checked from the workspace.

## What was confusing

| Finding | Change in this review |
| --- | --- |
| The Studio offered three ways into Minato with different names, casts and download paths. A visitor could miss the current game. | Give After the Rain the only island Play button. The guide explains the characters, first errand, keyboard and touch controls. Search metadata and the sitemap point to the current pages. |
| The homepage showed a harbour from the earlier project beside work in engineering and teaching. It was hard to tell which experience the picture advertised. | Label the harbour as a studio model. Name the game, films and interactive ferry in the Studio introduction. Keep the engineering and teaching sections intact. |
| The Limehouse Street link launched a 3D adventure. The two accounts of making the films lived in separate journal posts. | Give all three films a shared production page, set photographs, four objects to inspect and links to the screenings in order. Both journal posts lead back. |
| Camera and character tools still promoted a retiring game. Removing their shared assets would break working features. | Keep Pocket Camera and Johansson Studio. Clarify local saves, replace the old promotional graphics and send visitors to the island guide. |

## Keep, adapt or retire

| Source | In the review build | Recommendation |
| --- | --- | --- |
| After the Rain | The sole playable island, with the existing village, shop, school, ferry quay, weather and realistic cast. Maggie replaces Ruta throughout the game. Six English voice clips give Thuan and Maggie distinct female voices. | Keep these sets, character names and geography consistent across game and film. Keep the approved model file names, including `ruta.glb`, for compatibility. |
| Sakura Shōten | The warm buns from the original shop story now give Thuan a reason to send the player to Maggie. The shop on the actual sign remains Minato Shōten. | Test one small interaction next, such as a capsule toy by the till. Retire the separate Godot launcher, separate shop map and installer links from the public site. |
| Johansson World / Town | Everyday island encounters inform the delivery. Keep the working harbour diorama, art, camera effects, cast designs, animation tools and attribution ledger. | Retire the separate island game, its menu, browser bundle, installation prompts and competing cast names. Keep the cartoon rigs available to the studio. Do not copy the old economy or assume saves and character rigs are interchangeable. |
| Limehouse | The lantern, pocket watch, tankard and iron open in the 3D inspector without starting the street game. The photographs show the interactive reconstruction. | Try the sea bag, barometer and maritime lantern on the island quay after checking scale, texture cost and provenance. Keep the Victorian streets, costumes and story in London. No Limehouse prop was placed in Minato in this build. |
| Pocket Isle | No project identified in the available repositories, site or connected Drive. The Development drive was unavailable. | Leave it out as agreed. Pocket Camera is a separate photo tool. |

**Suggested first cartoon short.** Shoot the same counter and quay twice. A cartoon courier makes an elaborate dash to keep the buns warm, reaches Maggie and finds her patiently holding the ferry timetable upside down. Use the same road, weather and sight lines as the game. Test foot contact, hand positions and eyelines with one rig before adapting more of the cast. This is a production idea. No film or playable cast switch was added.

## What to try

1. Open the island guide. Select **Hear Thuan**, then **Hear Maggie**. The first stops when the second starts.
2. Start the game, choose **1 Shop** and approach Thuan. Use **E** or tap the talk prompt. Try both answers, then take the buns. Voice can be silenced while the text stays visible. The preference persists.
3. Choose **4 Quay**, walk towards Maggie near the vending machines and give her the parcel. Try rain to see her move towards the shelter. The errand has no timer and starts over on reload.
4. Open Limehouse and turn the lantern with a drag or the arrow keys. Close it with Escape, play Polly’s answers and try the three film links. The making-of text is based on [the first film post](../blog/jack-the-ripper-film/index.html) and [the sequel post](../blog/the-fog-never-gave-him-back/index.html).

## Routing and preservation

- `/johansson-town/`, the rain alley and the old loading report go to the game. Shared avatar codes still open the character editor. The replacement worker unregisters itself when updated. Existing saves remain in browser storage. Previously installed copies may need to reconnect before they update.
- `/world/` and `/johansson-world/` go to the guide. Sakura pages lead to the delivery section. Play links go straight to After the Rain. The World Pages build publishes redirects and the searchable credits, omitting the old Godot download. The earlier guides, models, project history and release files remain available as source material.
- `/animation-studio/limehouse-street/` goes to the film page. At the checked main revision, that address had become **The Last Bell**. Its entry file was preserved as unlisted `last-bell.html` beside existing development previews. It has no Studio game listing. Its own story characters were left alone.
- Keep the Town asset paths in place. The Office diorama, scene tools and photo renderer import them. The editor uses the same storage keys and design formats, with current names for Sverker, Christina and Erik. Pocket Camera’s Strong eyebrow now matches the shared recipe. See the [camera checks](../camera/HANDOVER-FUN-2026-11-12.md).

## Approved source revisions

Each local `development` branch began at the listed `main`. All four remote heads matched the recorded bases immediately before publication. No PR is needed. The game was pushed first at `b8dcf83c3f6061bbc1b1a57b3568fd40fdefe936` including the updated release records. The website review at `b09b9524629f2a49a4236ce3ec239bacf584dfca` is followed by this publication note. Town and World follow the game and guide, with release records at `3edcf5fdc519c29f94e456659e4e5038dc32df82` and `dc9ae9edffd4aee8f3135343350d70bea6f905b1` respectively.

| Repository | Main at checkout | Tested content |
| --- | --- | --- |
| nj22az.github.io | `6a7442f6dafc55282045da2e29dbb6c3b3d6970f` | `71307294e9261506d8ae64f31a00c90bbae58d05` |
| after-the-rain | `250345c0bf371668e3a92d71b70f3e65099d038b` | `374077a481c251b7d291d0270b8a753597613d9b` |
| johansson-town | `9fdf8304dbaf4f5d9dd036c176c99152ee6bbde6` | `52a30c5ed67a56d06062a5fcaddda04dab06b1dc` |
| johansson-world | `c8cf856341511e68b5a3db749a5a840ef8617e9a` | `8e6c0e1bbb90ade442c76012f06674ea2ba35a6e` |

The previous Office design and World Pages checks were green at inspection. The remote Office `development` branch at `6079d0e` contains separate work. Preserve it. Reconcile the sitemap with open Office PR #427 if still applicable. PR #441 concerns the ferry and is separate. Both PRs were still open at preflight. Leave their branches unchanged.

## Verification

- **Game.** Three independent audits covered technical integrity, matched shop and quay screenshots, and interaction on desktop and emulated touch screens. All five locked model hashes matched. All six voice files decoded and played. The audits exercised interruption, muting, recovery from failed audio, scene changes and the complete delivery. On a tablet, the edge of the inactive joystick can show behind dialogue.
- **Site.** Homepage and Studio review passed six profiles, including 200% zoom and script-disabled checks. The harbour controller and four diorama layouts passed. Both new pages passed at six widths from 320 to 1280 pixels. All four props, keyboard controls, focus return and switching voice samples passed in Chromium.
- **Links.** 109 unique site destinations and assets checked, including the separately hosted StepBuddy page on the public site. The combined preview passed 18 old addresses with scripts enabled and disabled, plus avatar and credit query handling. Filtering and clearing the ledger restored all 37 entries. Repeat with [island.browser.mjs](../tools/office-home/island.browser.mjs) using the existing Office Playwright runtime and `OFFICE_SITE_URL` set to the combined origin.
- **Tools.** Pocket Camera passed 23 Node suites, 11 branding checks, 13 face sticker checks and 13 offline checks covering 730 files. Studio passed 11 focused Node checks and browser checks at four sizes, including saved looks, home storage, library and menu access. External font loading was excluded.
- **Build.** CSS bundle, changed scripts, XML, workflow YAML, staging shell syntax and whitespace checks passed. The preview mirrors all four public path layouts. The results above refer to the pre-publication tests.

## Publication checks

Review Thuan, Maggie and Polly’s voices, try touch and audio on physical iOS Safari and check the external film players. Device tests, third-party video playback and an upgrade from an installed legacy app remain unverified. Keep the R11b approval record separate. Publish After the Rain and the Office first, verify the live guide and MP3s, then deploy the two retirement workflows. Recheck old paths, credits, camera offline use and avatar links. Preserve the existing release archives.
