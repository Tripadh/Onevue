# Default media — sources and licences

Every asset the templates ship with is bundled locally under
`public/media/defaults/`. Nothing is hotlinked.

All of them come from [Mixkit](https://mixkit.co) (an Envato property) and are
used under Mixkit's free licences: the **Stock Video Free License** for the
background clips and the **Stock Music Free License** for the tracks. Both
permit personal and commercial use without attribution; the credits below
are kept because the licences ask that the source be recorded, and because a
template that a stranger will look at should be able to say where its media
came from.

Items Mixkit marks *Restricted License* were excluded deliberately.

| Template | Asset | Creator | Source | Licence |
|---|---|---|---|---|
| identity-archive | Abstract Orange Glow | Mixkit contributor | [https://mixkit.co/free-stock-video/abstract-orange-glow-101440/](https://mixkit.co/free-stock-video/abstract-orange-glow-101440/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| identity-archive | Lo-Fi 02 | Lily J | [https://mixkit.co/free-stock-music/lo-fi-02/](https://mixkit.co/free-stock-music/lo-fi-02/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |
| night-shift | Traffic on a rainy night | Mixkit contributor | [https://mixkit.co/free-stock-video/traffic-on-a-rainy-night-4331/](https://mixkit.co/free-stock-video/traffic-on-a-rainy-night-4331/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| night-shift | Feedback Dreams | Eugenio Mininni | [https://mixkit.co/free-stock-music/feedback-dreams/](https://mixkit.co/free-stock-music/feedback-dreams/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |
| open-canvas | Clouds and blue sky background | Mixkit contributor | [https://mixkit.co/free-stock-video/clouds-and-blue-sky-background-2408/](https://mixkit.co/free-stock-video/clouds-and-blue-sky-background-2408/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| open-canvas | Slow Pop | Arulo | [https://mixkit.co/free-stock-music/slow-pop/](https://mixkit.co/free-stock-music/slow-pop/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |
| terminal | A laptop and four screens running green text scripts | Mixkit contributor | [https://mixkit.co/free-stock-video/a-laptop-and-four-screens-running-green-text-scripts-50749/](https://mixkit.co/free-stock-video/a-laptop-and-four-screens-running-green-text-scripts-50749/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| terminal | Deep Techno Ambience | Alejandro Magaña (A. M.) | [https://mixkit.co/free-stock-music/deep-techno-ambience/](https://mixkit.co/free-stock-music/deep-techno-ambience/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |
| scrapbook | Bright orange sunset on beach | Mixkit contributor | [https://mixkit.co/free-stock-video/bright-orange-sunset-on-beach-2168/](https://mixkit.co/free-stock-video/bright-orange-sunset-on-beach-2168/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| scrapbook | Long Gone | Michael Ramir C. | [https://mixkit.co/free-stock-music/long-gone/](https://mixkit.co/free-stock-music/long-gone/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |
| brutalist | A vast concrete road with vehicles moving through its lanes | Mixkit contributor | [https://mixkit.co/free-stock-video/a-vast-concrete-road-with-vehicles-moving-through-its-lanes-52022/](https://mixkit.co/free-stock-video/a-vast-concrete-road-with-vehicles-moving-through-its-lanes-52022/) | Mixkit Stock Video Free License ([terms](https://mixkit.co/license/#videoFree)) |
| brutalist | New Bass 01 | Lily J | [https://mixkit.co/free-stock-music/new-bass-01/](https://mixkit.co/free-stock-music/new-bass-01/) | Mixkit Stock Music Free License ([terms](https://mixkit.co/license/#musicFree)) |

## Rebuilding

```bash
python3 scripts/build-default-media.py --force
```

The script downloads the sources from Mixkit's asset CDN, trims each one to
the window that carries the shot, cross-fades the clips into seamless loops,
grades them to each template's palette and re-encodes the tracks with a fade
at both ends.
