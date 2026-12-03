# WP7 "Metro" reference digest (WP7.0 / 7.5 Mango era)

Compiled 2026-12-03. Units are WP7 pixels at the 480x800 reference unless stated. Times in ms.

The `raw/` paths below point into the research clones this digest was read from. They are not checked in; clone the repositories listed under Sources to read the originals. [style-guide.md](style-guide.md) is the guide this library follows; this file is its evidence.

## Provenance legend

| Tag        | Meaning                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **[S]**    | READ directly in source code saved under `raw/` (file named in each table)                                                                     |
| **[D]**    | READ in decompiled `Microsoft.Phone.Controls.dll` saved under `raw/phone-controls-decompiled-lucryn/` (decompilation, not MS-published source) |
| **[M]**    | READ in an official Microsoft doc page, fetched through a page-to-markdown tool (not saved raw; see Gaps)                                      |
| **[X]**    | Extracted by a summarising fetch tool from a source file I did not see byte-for-byte (higher transcription risk)                               |
| **[2]**    | Secondhand (blog / search-result snippet)                                                                                                      |
| **[U]**    | UNVERIFIED (from memory)                                                                                                                       |
| **[calc]** | Derived by me from [S]/[D] values                                                                                                              |

Sources (short keys used below):

| Key   | What                                                                                                                | Where                                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| TK    | Windows Phone Toolkit, final MS archive, commit `4e4fd5d`                                                           | https://github.com/microsoftarchive/WindowsPhoneToolkit -> `raw/_clones/ms/`                                         |
| TK11  | Silverlight for WP Toolkit, Mango-era mirror, last commit 2011-10-02 `9e75ba6`                                      | https://github.com/jesperll/PhoneToolkit -> `raw/_clones/jesperll/WindowsPhone71/`                                   |
| MPC   | Decompiled Microsoft.Phone.Controls (AssemblyVersion 7.0.0.0, FileVersion 3.0.30701.2351)                           | https://github.com/lucryn/7Marketplace-SRC (`Microsoft.Phone.Controls/`) -> `raw/phone-controls-decompiled-lucryn/`  |
| WPF   | dotnet/wpf easing reference source (WPF, same class design as Silverlight; not the Silverlight binary)              | https://github.com/dotnet/wpf/tree/main/src/Microsoft.DotNet.Wpf/src/PresentationCore/System/Windows/Media/Animation |
| THEME | MSDN "Theme resources for Windows Phone" (archived page is the **WP8** revision)                                    | https://learn.microsoft.com/en-us/previous-versions/windows/apps/ff769552(v=vs.105)                                  |
| PTM   | Jeff Wilcox PhoneThemeManager `ThemeManager.cs` (MS engineer's OSS lib that hard-codes the dark/light theme values) | https://raw.githubusercontent.com/jeffwilcox/wp-thememanager/master/src/JeffWilcox.PhoneThemeManager/ThemeManager.cs |
| DL    | MSDN "Design library for Windows Phone" pages (archived = **WP8** revisions)                                        | index: https://learn.microsoft.com/en-us/previous-versions/windows/apps/hh202915(v=vs.105)                           |
| KRUZ  | "From Transportation to Pixels", Mike Kruzeniski, Windows Phone Developer Blog, 2011-02-17                          | https://blogs.windows.com/windowsdeveloper/2011/02/17/from-transportation-to-pixels/                                 |

TK paths below are relative to `raw/_clones/ms/Microsoft.Phone.Controls.Toolkit/` unless they start with `WP7/` (= `raw/_clones/ms/Microsoft.Phone.Controls.Toolkit.WP7/`).

---

## 1 Motion

### 1.1 Page transitions (TK `Transitions/Storyboards/*.xaml`, `Transitions/Transitions.cs`) [S]

All 27 storyboards are identical (ignoring line endings) between TK and TK11 except `SwivelBackwardOut` (noted). "Exp(n)" = `ExponentialEase Exponent=n`.

Projection setup per family (`Transitions.cs`):

| Family           | Setup on element                                                                     |
| ---------------- | ------------------------------------------------------------------------------------ |
| Turnstile        | `PlaneProjection { CenterOfRotationX = 0 }` (hinge = left edge; Y stays default 0.5) |
| TurnstileFeather | `PlaneProjection { CenterOfRotationX = 0 }` then per-item projection, see 1.2        |
| Swivel           | `new PlaneProjection()` (defaults: center 0.5, 0.5)                                  |
| Rotate, Roll     | `PlaneProjection { CenterOfRotationX = 0.5, CenterOfRotationY = 0.5 }`               |
| Slide            | `RenderTransform = new TranslateTransform()`                                         |

Turnstile (property `PlaneProjection.RotationY`, degrees):

| Storyboard           | Rotation from -> to | Duration | Easing         | Opacity track                                          |
| -------------------- | ------------------- | -------- | -------------- | ------------------------------------------------------ |
| TurnstileForwardIn   | -80 -> 0            | 350      | Exp(6) EaseOut | 0 at 0 -> 1 at 10 ms (linear); Visibility=Visible at 0 |
| TurnstileForwardOut  | 0 -> 50             | 250      | Exp(6) EaseIn  | 1 at 0, 1 at 240, 0 at 250                             |
| TurnstileBackwardIn  | 50 -> 0             | 350      | Exp(6) EaseOut | 0 at 0 -> 1 at 10 ms                                   |
| TurnstileBackwardOut | 0 -> -80            | 250      | Exp(6) EaseIn  | 1 at 0, 1 at 240, 0 at 250                             |

Slide (TranslateTransform X or Y, px; opacity uses the same easing and duration):

| Storyboard        | Translate from -> to | Opacity | Duration | Easing (both tracks) |
| ----------------- | -------------------- | ------- | -------- | -------------------- |
| SlideUpFadeIn     | Y 200 -> 0           | 0 -> 1  | 350      | Exp(6) EaseOut       |
| SlideUpFadeOut    | Y 0 -> -200          | 1 -> 0  | 250      | Exp(6) EaseOut       |
| SlideDownFadeIn   | Y -200 -> 0          | 0 -> 1  | 350      | Exp(6) EaseOut       |
| SlideDownFadeOut  | Y 0 -> 200           | 1 -> 0  | 250      | Exp(6) EaseOut       |
| SlideLeftFadeIn   | X 200 -> 0           | 0 -> 1  | 500      | Exp(6) EaseOut       |
| SlideLeftFadeOut  | X 0 -> -200          | 1 -> 0  | 300      | Exp(6) EaseOut       |
| SlideRightFadeIn  | X -200 -> 0          | 0 -> 1  | 500      | Exp(6) EaseOut       |
| SlideRightFadeOut | X 0 -> 200           | 1 -> 0  | 300      | Exp(6) EaseOut       |

Note: the slide _outs_ also use EaseOut (not EaseIn).

Swivel (`PlaneProjection.RotationX`, degrees):

| Storyboard          | Rotation keyframes                      | Easing                                                | Opacity track              |
| ------------------- | --------------------------------------- | ----------------------------------------------------- | -------------------------- |
| SwivelForwardIn     | -45 at 0 -> 0 at 350                    | Exp(6) EaseOut                                        | 1 at 0                     |
| SwivelForwardOut    | 0 -> 90 at 250                          | Exp(**15**) EaseIn                                    | 1, 1 at 240, 0 at 250      |
| SwivelBackwardIn    | -45 at 0, -30 at 200 (linear), 0 at 350 | last segment Exp(6) EaseOut                           | 0 at 0, 0 at 200, 1 at 210 |
| SwivelBackwardOut   | 0 -> 60 at 250                          | TK: Exp(**6**) EaseIn; TK11 (2011): Exp(**1**) EaseIn | 1, 1 at 240, 0 at 250      |
| SwivelFullScreenIn  | -30 -> 0 at 350                         | Exp(6) EaseOut                                        | 1 at 0                     |
| SwivelFullScreenOut | 0 -> 30 at 250                          | Exp(1) EaseIn                                         | 1, 1 at 240, 0 at 250      |

Rotate (`PlaneProjection.RotationZ`; all 250 ms; rotation easing Exp(1); opacity easing `SineEase EaseOut`):

| Storyboard                   | Rotation from -> to | Rotation ease mode | Opacity |
| ---------------------------- | ------------------- | ------------------ | ------- |
| RotateIn90Clockwise          | 90 -> 0             | EaseOut            | 0 -> 1  |
| RotateIn90CounterClockwise   | -90 -> 0            | EaseOut            | 0 -> 1  |
| RotateIn180Clockwise         | 180 -> 0            | EaseOut            | 0 -> 1  |
| RotateIn180CounterClockwise  | -180 -> 0           | EaseOut            | 0 -> 1  |
| RotateOut90Clockwise         | 0 -> -90            | EaseIn             | 1 -> 0  |
| RotateOut90CounterClockwise  | 0 -> 90             | EaseIn             | 1 -> 0  |
| RotateOut180Clockwise        | 0 -> -180           | EaseIn             | 1 -> 0  |
| RotateOut180CounterClockwise | 0 -> 180            | EaseIn             | 1 -> 0  |

RTL flow direction swaps clockwise/counterclockwise.

Roll (`RotationZ`): 0 at 0 -> 45 at 300 (Exp(6) EaseOut) -> 90 at 600 (linear). No opacity track.

TransitionService / TransitionFrame (`Transitions/TransitionService.cs`, `TransitionFrame.cs`) [S]:

| Fact                                                         | Value                                                                                                       |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Default `NavigationInTransition` / `NavigationOutTransition` | `null` (no transition unless the page opts in)                                                              |
| Sequencing                                                   | Out transition runs to completion, then the in transition starts (not overlapped)                           |
| During transition                                            | Presenters get `BitmapCache`, `IsHitTestVisible=false`; new presenter Opacity 0 until its transition begins |
| Skipped when                                                 | `!e.IsNavigationInitiator` (shell animates app deactivation itself)                                         |

### 1.2 Feathered turnstile (TK `Effects/TurnstileFeatherEffect.cs`) [S]

Not present in TK11 (Oct 2011); added in a later toolkit release.

| Mode        | Angle from -> to (RotationY) | Duration | Stagger per item | Easing         | Opacity                                                                   |
| ----------- | ---------------------------- | -------- | ---------------- | -------------- | ------------------------------------------------------------------------- |
| ForwardIn   | -80 -> 0                     | 350      | 40 x index       | Exp(6) EaseOut | element hidden (0) until its begin time, then set to original instantly   |
| ForwardOut  | 0 -> 50                      | 250      | 50 x index       | Exp(6) EaseIn  | zero-duration original -> 0 at `50*i + 250`                               |
| BackwardIn  | 50 -> 0                      | 350      | 50 x index       | Exp(6) EaseOut | hidden until begin time                                                   |
| BackwardOut | 0 -> -80                     | 250      | 40 x index       | Exp(6) EaseIn  | zero-duration change at `40*i + 250` (target not read; ForwardOut's is 0) |

| Other                         | Value                                                                                                                                                                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FeatheringCenterOfRotationX` | -0.2 (hinge 20% of element width to the left of the element)                                                                                                                                             |
| Vertical pivot                | each element gets `GlobalOffsetY = -offset` and a compensating `TranslateTransform.Y = offset`, where `offset = frameHeight/2 - elementCenterY`, so all items rotate around the screen's vertical centre |
| Ordering                      | by attached `FeatheringIndex` (ascending); only targets intersecting the viewport and not under a transparent parent are animated                                                                        |

### 1.3 Tilt effect (TK `Effects/TiltEffect.cs`; constants identical in TK11 `Tilt/TiltEffect.cs`) [S]

| Constant                      | Value                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `MaxAngle`                    | 0.3 rad (= 17.19 deg [calc])                                                                                            |
| `MaxDepression`               | 25 px (`GlobalOffsetZ = -depression`)                                                                                   |
| Press                         | applied immediately, no animation; follows finger while dragging                                                        |
| `TiltReturnAnimationDelay`    | 200                                                                                                                     |
| `TiltReturnAnimationDuration` | 100 (RotationX, RotationY, GlobalOffsetZ all -> 0)                                                                      |
| Return easing                 | none (linear) by default; optional `UseLogarithmicEase` = `ln(t+1)/ln 2` as EaseInCore with the base-class default mode |

Math (verbatim logic): `nx, ny` = touch point normalised to 0..1 in the container.
`xMag=|nx-0.5|`, `yMag=|ny-0.5|`, `angleMagnitude = xMag+yMag`,
`angle = angleMagnitude * 0.3 * 180/pi`, `depression = (1 - angleMagnitude) * 25`,
`RotationY = angle * xMag/(xMag+yMag) * -sign(nx-0.5)`, `RotationX = angle * (1 - xMag/(xMag+yMag)) * sign(ny-0.5)`.
Centre press = 25 px straight down, no tilt; corner press = 17.19 deg total, 0 depression. Projection centre is the element centre (GlobalOffsetX/Y compensate when the tilt container differs).

### 1.4 SlideInEffect - staggered pivot content (TK `Effects/SlideInEffect.cs`) [S]

| Constant                         | Value                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `ProportionalOffset`             | 50 px per `LineIndex` (start X = +/- LineIndex x 50; sign follows swipe direction) |
| Keyframes (TranslateTransform.X) | `from` at 0; `from` at 350 (hold); `from x 0.90` at 420 (linear); 0 at 1050        |
| Final segment easing             | Exp(5) EaseOut                                                                     |
| `ExponentialInterpolationWeight` | 0.90                                                                               |

### 1.5 Pivot (MPC `Controls_Pivot.cs`, `Controls_Primitives_PivotHeadersControl.cs`, `themes_generic.xaml`) [D]

| Behaviour                   | Value                                                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content change              | (1) items presenter slides to -/+ full width in 250 ms, **no easing function** (linear); (2) jumps to the opposite side (0 ms); (3) slides to 0 in 250 ms with `new QuarticEase()` (default mode, see 2) |
| Drag follow                 | `GoTo(cumulativeX, duration = abs(deltaX)/600 s)` (constant named `pixelsPerSecondTemporary = 600`)                                                                                                      |
| Commit threshold on release | `abs(cumulativeX) >= width/3`; otherwise spring back to 0 in 250 ms QuarticEase. Any horizontal flick (angle 0 or 180) commits                                                                           |
| Wrap                        | index wraps both directions; queued index changes play sequentially                                                                                                                                      |
| Header strip during drag    | canvas X = `cumulative/contentWidth * w`, where w = selected header width (dragging left) or previous header width (dragging right)                                                                      |
| Header strip on change      | canvas -> `-itemWidth`; duration = `0.25 + abs(r*0.25)` s, `r = (itemWidth - abs(currentOffset))/itemWidth` (= 500 ms from rest [calc]); QuarticEase; then reorder + reset to 0                          |
| Multi-step header jumps     | total budget `PivotSeconds = 0.5` s split by header width; only the last step eased (QuarticEase)                                                                                                        |
| Wrapped header fade-in      | opacity 0 -> 1 in 125 ms (only if remaining headers are narrower than the control)                                                                                                                       |
| Unselected header opacity   | 0.4; selected 1; switch is `Duration="0"` (instant)                                                                                                                                                      |
| Pivot item visibility       | non-selected items Opacity 0 + not hit-testable (only one item rendered at a time)                                                                                                                       |

### 1.6 Panorama (MPC `Controls_Panorama.cs`, `Controls_Primitives_Panning*.cs`, `Controls_Primitives_PanoramaPanel.cs`) [D]

| Behaviour                          | Value                                                                                                            |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Flick / snap / entrance duration   | 800 (`DefaultDuration`; `FlickDuration`, `SnapDuration`, `EntranceDuration` all alias it)                        |
| Drag-follow duration               | 150 (`PanDuration`), retargeted on every drag delta                                                              |
| Easing, all three layers           | `new ExponentialEase { Exponent = 5 }` (default mode EaseOut, see 2)                                             |
| Entrance                           | frame 0: all layers jump to offset `+ViewportWidth`; frame 1: animate to 0 over 800                              |
| Item width                         | `ViewportWidth - 48` (`Spacing = 48`) = 432 at 480; so 48 px of the next item peeks on the right                 |
| Wide (horizontal-orientation) item | `max(432, desired width)`; gets an extra snap stop at its right edge minus 48                                    |
| Snap threshold                     | `viewportWidth / 3` (`SnapThresholdDivisor = 3`) of the neighbouring item in view decides direction              |
| Flick                              | always moves exactly one stop in the flick direction; drag ignored once `abs(cumulative) > ViewportWidth`        |
| Wrap-around                        | yes; layers render left/right "wraparound" bitmap copies and jump by content width                               |
| Items layer pan rate               | 1.0                                                                                                              |
| Background pan rate                | `(max(VW, bgWidth) - VW/5*4) / max(VW, itemsWidth)`; integer math, `VW/5*4` = 384 at 480                         |
| Title pan rate                     | `(max(VW, titleWidth + 0.625*VW) - VW/5*4) / max(VW, itemsWidth)` (0.625*480 = 300)                              |
| Example [calc]                     | 4 items (itemsWidth 1728), 1024 px background: bg rate = 640/1728 = 0.370; 700 px title: (1000-384)/1728 = 0.356 |
| Solid-colour background            | layer is static (no parallax)                                                                                    |
| `PanningOpacity`                   | const 0.7 exists in Panorama; I did not find its use in the files read                                           |
| Unused overload                    | `GoTo(offset)` computes duration = `abs(delta) * 2` ms                                                           |

### 1.7 HubTile (TK `WP7/Themes/Generic.xaml` lines 1049-1290, `HubTile/HubTileService.cs`, `HubTileConverters.cs`) [S]

Structure: viewport H tall clips a `TitlePanel` 2H tall (row 0 = accent block with title text at bottom, row 1 = image). `Viewport` has `PlaneProjection CenterOfRotationY=0.25`; back panel is pre-rotated `RotationX=180`.

| State        | TitlePanel TranslateY | Viewport RotationX | Shows                                    |
| ------------ | --------------------- | ------------------ | ---------------------------------------- |
| Expanded     | -1 x H                | 0                  | image only                               |
| Semiexpanded | -0.4566 x H           | -                  | title block over upper part, image below |
| Collapsed    | 0                     | -                  | accent block with title                  |
| Flipped      | -1 x H                | 180                | back (notification/message + back title) |

| Transition                                   | Value                                                                                                                                                       |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Duration, every state change                 | 850                                                                                                                                                         |
| Easing                                       | `CubicEase EaseOut` (`HubTileEaseOut`)                                                                                                                      |
| Flip                                         | RotationX 0 -> 180 (to Flipped), 180 -> 360 (back to Expanded); image/back-panel visibility swapped at 185 ms                                               |
| Default size                                 | 173 x 173; background `PhoneAccentBrush`; foreground `#FFFFFFFF`                                                                                            |
| Size enum (final toolkit, WP8-era additions) | Default 173x173, Small 99x99, Medium 210x210, Large 432x210                                                                                                 |
| Title text                                   | Segoe WP (Normal), 41 px, line height 39, margin 10,0,0,6, no wrap                                                                                          |
| Back: notification                           | Large (32), line height 32, margin 8,8,0,6; message: Normal (20), line height 23.333, wrap, margin 10,10,10,6; back title: SemiBold Normal, margin 10,0,0,6 |

HubTileService scheduler:

| Fact             | Value                                                                                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First tick       | 2500 ms after first tile registers                                                                                                                             |
| Subsequent ticks | `Random.Next(1, 31) * 100` = 100..3000 ms, re-rolled every tick                                                                                                |
| Per tick         | 1 random enabled tile changes state (`NumberOfSimultaneousAnimations = 1`)                                                                                     |
| Cool-down        | that tile sits out `WaitingPipelineSteps = 3` ticks                                                                                                            |
| State machine    | Expanded -> Semiexpanded or Flipped (50/50 when both allowed; Small tiles never change); Semiexpanded -> Collapsed; Collapsed -> Expanded; Flipped -> Expanded |

### 1.8 Indeterminate progress (five dots) (TK `WP7/Themes/Generic.xaml` 901-1048, `ProgressBar/RelativeAnimatingContentControl.cs`) [S]

| Fact                                             | Value                                                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Dots                                             | 5 rectangles, 4 x 4 px, fill = Foreground (default `PhoneAccentBrush`), container padding 12,0                           |
| Storyboard                                       | Duration 4400, `RepeatBehavior=Forever`                                                                                  |
| Per-dot X keyframes (percent of container width) | 0% at 0; 33% at 500 (Exp(1) EaseOut); 66% at 2000 (linear); 100% at 2500 (Exp(1) EaseIn)                                 |
| Encoding                                         | XAML values are 0.1 / 33.1 / 66.1 / 100.1; the `.1` is a "magic number" marking width-relative values, ratio = value/100 |
| Per-dot opacity                                  | 1 at begin (discrete), 0 at 2500 (discrete)                                                                              |
| Stagger                                          | BeginTime 0, 200, 400, 600, 800 for dots 1-5                                                                             |
| Show / hide                                      | opacity fade 250 to Normal, 750 to Hidden                                                                                |

### 1.9 Other toolkit controls [S]

| Control                         | Animation                                                                                                                                                                                                                                             | Source                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| ToggleSwitch                    | thumb + track fill translate X 0 <-> 69; `VisualTransition GeneratedDuration` 50 ms each way (no easing on the transition); thumb follows finger while dragging; disabled: opacity 0.3                                                                | `WP7/Themes/Generic.xaml` 109-315, `Primitives/ToggleSwitchButton.cs`                                                          |
| ListPicker (in-place expand)    | height + items translate, 200 ms, `ExponentialEase EaseInOut Exponent=4`; expands in place when `Items.Count <= ItemCountThreshold` (default 5), else full-page picker                                                                                | `ListPicker/ListPicker.cs` 616-619, 443                                                                                        |
| ListPicker full-mode page       | items + header start RotationX -90; open: -45 -> 0, 350 ms, Exp(5) EaseOut; close: 0 -> 90, 250 ms, Exp(5) EaseIn; stagger 30 ms x index (header = 0, first item = 1)                                                                                 | `WP7/ListPicker/ListPickerPage.xaml.cs` 417-443                                                                                |
| ContextMenu: page zoom          | snapshot of page scales 1 -> 0.94 about its centre, 420 ms, `ExponentialEase EaseInOut` (default Exponent 2); optional dim layer opacity 0 -> 0.3, same timing (`IsFadeEnabled`)                                                                      | `ContextMenu/ContextMenu.cs` 1198-1222                                                                                         |
| ContextMenu: menu open          | outer panel ScaleX 0 -> 1 over 0-300 (linear); inner grid ScaleY 0 at 300 -> 1 at 420 (linear); edge rectangles opacity pop at 410; Closed state is `Duration=0`                                                                                      | `WP7/Themes/Generic.xaml` 316-465                                                                                              |
| DatePicker / TimePicker page    | open: RotationX -50 -> 0, 200 ms, no easing; close: -> 90, 200 ms, `ExponentialEase EaseIn` (default Exponent 2)                                                                                                                                      | `DateTimePickers/DatePickerPage.xaml`                                                                                          |
| LoopingSelector                 | snap-to-item 500 ms `ExponentialEase EaseInOut`; drag follow 100 ms `ExponentialEase` (defaults); `DragSensitivity` 12 px; item state fade `GeneratedDuration` 200; non-selected item content opacity 0.6                                             | `Primitives/LoopingSelector.cs` 31-37, Generic.xaml 552-604                                                                    |
| Flick physics (LoopingSelector) | `v = v0 * 0.2^t` (Friction 0.2); stop when speed < 80 px/s (ParkingSpeed); cap 4000 px/s; `t_stop = ln(80/abs(v0)) / ln(0.2)`; distance `= v0 (0.2^t - 1)/ln 0.2`; played as `ExponentialEase EaseIn` with `Exponent = t_stop * ln 0.2` (negative)    | `Common/PhysicsConstants.cs`                                                                                                   |
| CustomMessageBox                | in: `SwivelBackwardIn`; out: `SwivelBackwardOut` (see 1.1)                                                                                                                                                                                            | `CustomMessageBox/CustomMessageBox.cs` 648, 723                                                                                |
| ExpanderView items (drop-down)  | stagger 35 ms x i; TranslateTransform.Y -150 -> 0 by `225+35i`, hold to `250+35i`; opacity 0 until `75+35i`, 1 at `250+35i`; `QuadraticEase EaseOut` on every keyframe                                                                                | `ExpanderView/ExpanderView.cs` 119-129, 539-586                                                                                |
| LongListSelector jump list      | **no animation in the library** (popup opens instantly; scrim = page background colour at alpha 0xA0). The MS _sample_ animates each group tile RotationX -60 -> 0 in 85 ms (open) and 0 -> 90 in 125 ms (close), `QuadraticEase EaseOut`, no stagger | `LongListSelector/LongListSelectorGroup.cs`; `raw/_clones/ms/PhoneToolkitSample/Samples/LongListSelectorSample.xaml.cs` 30-120 |

---

## 2 Easing math

Source: WPF reference source [X] (fetched via summariser; formulas short enough that I trust them, but re-check before shipping). Silverlight's classes share the same API and documented behaviour; the Silverlight MSDN "Easing Functions" page returned 404.

`EasingFunctionBase.Ease(t)`:

| Mode                               | Formula                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| EaseIn                             | `f(t) = EaseInCore(t)`                                                         |
| EaseOut (**default** `EasingMode`) | `f(t) = 1 - EaseInCore(1 - t)`                                                 |
| EaseInOut                          | `t < 0.5: 0.5 * EaseInCore(2t)`; else `0.5 * (1 - EaseInCore(2(1 - t))) + 0.5` |

| Class                   | EaseInCore(t)                                                 | Default parameter | Tag                                                             |
| ----------------------- | ------------------------------------------------------------- | ----------------- | --------------------------------------------------------------- |
| ExponentialEase         | `(e^(a t) - 1) / (e^a - 1)`, `a = Exponent`; if a == 0 -> `t` | Exponent = 2      | [X]; same form derived in TK `PhysicsConstants.cs` comments [S] |
| PowerEase               | `t^p`, `p = max(0, Power)`                                    | Power = 2         | [X]                                                             |
| BackEase                | `t^3 - t * amp * sin(pi t)`, `amp = max(0, Amplitude)`        | Amplitude = 1     | [X]                                                             |
| QuadraticEase           | `t^2`                                                         | -                 | [U]                                                             |
| CubicEase               | `t^3`                                                         | -                 | [U]                                                             |
| QuarticEase             | `t^4`                                                         | -                 | [U]                                                             |
| QuinticEase             | `t^5`                                                         | -                 | [U]                                                             |
| SineEase                | `1 - sin(pi/2 * (1 - t))`                                     | -                 | [U]                                                             |
| CircleEase              | `1 - sqrt(1 - t^2)`                                           | -                 | [U]                                                             |
| ElasticEase, BounceEase | not looked up                                                 | -                 | gap                                                             |

Closed forms used above [calc]: Exp(6) EaseOut = `1 - (e^(6(1-t)) - 1)/(e^6 - 1)`; Exp(6) EaseIn = `(e^(6t) - 1)/(e^6 - 1)`. Exp(1) is nearly linear. Because the default mode is EaseOut, `new QuarticEase()` = `1 - (1-t)^4` and `new ExponentialEase{Exponent=5}` = EaseOut.

---

## 3 Type

Font families [M] (THEME, WP8 revision): `PhoneFontFamilyNormal` = Segoe WP; `PhoneFontFamilyLight` = Segoe WP Light; `PhoneFontFamilySemiLight` = Segoe WP Semilight; `PhoneFontFamilySemiBold` = Segoe WP Semibold. A 2011 blog copy of the WP7 MSDN page lists them as "Segoe UI ..." [2] (https://guyv.tistory.com/m/entry/Theme-Resources-for-Windows-Phone); Segoe WP is what the phone ships [U].

| Resource                     | px [M]  | pt [2] (WP7 page copy) |
| ---------------------------- | ------- | ---------------------- |
| PhoneFontSizeSmall           | 18.667  | 14                     |
| PhoneFontSizeNormal          | 20      | 15                     |
| PhoneFontSizeMedium          | 22.667  | 17                     |
| PhoneFontSizeMediumLarge     | 25.333  | 19                     |
| PhoneFontSizeLarge           | 32      | 24                     |
| PhoneFontSizeExtraLarge      | 42.667  | 32                     |
| PhoneFontSizeExtraExtraLarge | 72      | 54                     |
| PhoneFontSizeHuge            | 186.667 | 140                    |

px = pt x 4/3 holds for every row [calc]. Minimum text size: "The minimum font size on Windows Phone is 15 points" [M] (DL hh202889).

Text styles [M] (THEME; all `BasedOn PhoneTextBlockBase` = Normal family, Normal size, `PhoneForegroundBrush`, margin `PhoneHorizontalMargin` 12,0):

| Style                     | Family    | Size               | Foreground                   |
| ------------------------- | --------- | ------------------ | ---------------------------- |
| PhoneTextNormalStyle      | Normal    | Normal 20          | Foreground                   |
| PhoneTextSubtleStyle      | Normal    | 20                 | PhoneSubtleBrush             |
| PhoneTextTitle1Style      | SemiLight | ExtraExtraLarge 72 | Foreground                   |
| PhoneTextTitle2Style      | SemiLight | Large 32           | Foreground                   |
| PhoneTextTitle3Style      | SemiLight | Medium 22.667      | Foreground                   |
| PhoneTextSmallStyle       | Normal    | Small 18.667       | PhoneSubtleBrush             |
| PhoneTextLargeStyle       | SemiLight | Large 32           | Foreground                   |
| PhoneTextExtraLargeStyle  | SemiLight | ExtraLarge 42.667  | Foreground                   |
| PhoneTextGroupHeaderStyle | SemiLight | Large 32           | PhoneSubtleBrush             |
| PhoneTextContrastStyle    | SemiBold  | 20                 | PhoneContrastForegroundBrush |
| PhoneTextAccentStyle      | SemiBold  | 20                 | PhoneAccentBrush             |
| PhoneTextHugeStyle        | Light     | Huge 186.667       | Foreground                   |

Type used by shell-style controls:

| Element                 | Spec                                                                                                                     | Tag                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Panorama title          | Segoe WP Light, FontSize 187, margin 10,-76,0,9                                                                          | [D] MPC generic.xaml |
| Panorama item header    | Segoe WP SemiLight, 72, margin 10,-2,0,26; item root margin 12,0,0,0                                                     | [D]                  |
| Pivot title             | no font set in template (inherits; margin 24,17,0,-7). Page templates use SemiBold 20 UPPERCASE                          | margin [D]; font [U] |
| Pivot header item       | Segoe WP SemiLight, 72, padding 21,0,1,0                                                                                 | [D]                  |
| Pivot item content      | margin 12,28,12,0                                                                                                        | [D]                  |
| Context menu item       | SemiLight, Large 32, padding 25,10,0,10                                                                                  | [S]                  |
| ToggleSwitch            | header: Normal 20 subtle; content: Light, Large 32                                                                       | [S]                  |
| ListPicker              | item FontSize MediumLarge 25.333; header Normal 20 subtle; full-mode item Light 43; full-mode page title SemiBold Medium | [S]                  |
| Date/time picker        | page title SemiBold Medium, margin 24,16,24,24; wheel number SemiBold 54; wheel label Normal 20 subtle                   | [S]                  |
| CustomMessageBox        | title SemiBold 20; caption SemiBold Large 32; message SemiLight Medium 22.667                                            | [S]                  |
| Jump-list tile (sample) | SemiBold 48 in 99x99 tile; group header SemiLight 48 in 62x62 accent square                                              | [S] sample           |

---

## 4 Layout metrics

| Metric                                                                             | Value                                                                                          | Tag                                                                               |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| PhoneHorizontalMargin                                                              | 12,0                                                                                           | [M] THEME                                                                         |
| PhoneVerticalMargin                                                                | 0,12                                                                                           | [M]                                                                               |
| PhoneMargin                                                                        | 12                                                                                             | [M]                                                                               |
| PhoneTouchTargetOverhang                                                           | 12                                                                                             | [M]                                                                               |
| PhoneTouchTargetLargeOverhang                                                      | 12,20                                                                                          | [M]                                                                               |
| PhoneTextBoxInnerMargin                                                            | 1,2                                                                                            | [M]                                                                               |
| PhonePasswordBoxInnerMargin                                                        | 3,2                                                                                            | [M]                                                                               |
| PhoneBorderThickness                                                               | 3                                                                                              | [M]                                                                               |
| PhoneStrokeThickness                                                               | 3                                                                                              | [M]                                                                               |
| Ideal touch target                                                                 | 9 mm square ("lowest average error rate", 1.6%)                                                | [M] DL hh202889                                                                   |
| Minimum touch target                                                               | 7 mm, only if width >= 15 mm or infrequently used                                              | [M]                                                                               |
| Minimum visual size of a touchable item                                            | 4.2 mm (page also says "don't go below 4.5 mm" in one table)                                   | [M]                                                                               |
| Minimum spacing between adjacent assets                                            | 2 mm                                                                                           | [M]                                                                               |
| mm -> px                                                                           | page says 9 mm is "roughly 90 pixels on a 262-dpi device"                                      | [M]                                                                               |
| WP7 guide px equivalents (9 mm = 34 px, 7 mm = 26 px, 2 mm = 8 px, 4.2 mm = 16 px) | recalled from UI Design & Interaction Guide v2.0                                               | [U]                                                                               |
| Status bar / system tray                                                           | 32 high portrait, 72 wide landscape, opaque                                                    | [M] DL hh202884; same constants in TK `CustomMessageBox.cs`, `ContextMenu.cs` [S] |
| Application bar                                                                    | 72 high portrait / 72 wide landscape, fixed; recommended opacity values 0, 0.5, 1              | [M]                                                                               |
| App bar icon image                                                                 | 48 x 48, white on transparent; glyph inside centred 26 x 26; circle drawn by the system        | [M]                                                                               |
| App bar buttons / menu                                                             | max 4 icon buttons; menu limited to 5 items to avoid scrolling; item text 14-20 chars          | [M]                                                                               |
| Toast                                                                              | accent-colour opaque bar at top, small app icon left, bold title + normal subtitle, shown 10 s | [M]                                                                               |
| Scroll indicators                                                                  | fade out 1 s after gesture ends                                                                | [M]                                                                               |
| Status bar extra indicators                                                        | slide in on double-tap for ~8 s                                                                | [M]                                                                               |
| Start tile                                                                         | 173 x 173                                                                                      | [2] MS p&p doc snippet; TK HubTile default 173 x 173 [S]                          |
| Wide tile 356 x 173, 12 px gutter between tiles                                    | (173+12+173 = 358, so at least one figure is off)                                              | [U]                                                                               |
| Panorama item width / peek                                                         | 432 wide, 48 peek at 480                                                                       | [D]                                                                               |
| Panorama background image                                                          | 480x800 to 1024x800; max ~5 sections; portrait only                                            | [M] DL hh202912                                                                   |
| Page content grid margin 12,0,12,0; title panel margin 12,17,0,28                  | recalled from VS page template                                                                 | [U]                                                                               |
| Reference resolution 480 x 800                                                     | MPC falls back to `min(w,480)`, `min(h,800)`                                                   | [D]                                                                               |

---

## 5 Color

Theme colours, ARGB hex. All rows [X] from PTM (third-party transcription of the SDK `ThemeResources.xaml`; the SDK file itself was not obtained).

| Resource                                          | Dark     | Light    |
| ------------------------------------------------- | -------- | -------- |
| PhoneBackground                                   | FF000000 | FFFFFFFF |
| PhoneForeground                                   | FFFFFFFF | DE000000 |
| PhoneChrome                                       | FF1F1F1F | FFDDDDDD |
| PhoneContrastBackground                           | FFFFFFFF | DE000000 |
| PhoneContrastForeground                           | FF000000 | FFFFFFFF |
| PhoneDisabled                                     | 66FFFFFF | 4D000000 |
| PhoneSubtle                                       | 99FFFFFF | 66000000 |
| PhoneSemitransparent                              | AA000000 | AAFFFFFF |
| PhoneBorder                                       | BFFFFFFF | 99000000 |
| PhoneInactive                                     | 33FFFFFF | 33000000 |
| PhoneInverseInactive                              | FFCCCCCC | FFE5E5E5 |
| PhoneInverseBackground                            | FFFFFFFF | FFDDDDDD |
| PhoneTextBox                                      | BFFFFFFF | 26000000 |
| PhoneTextBoxForeground                            | FF000000 | DE000000 |
| PhoneTextBoxEditBackground                        | FFFFFFFF | 00000000 |
| PhoneTextBoxEditBorder (PTM sets on OS 7 only)    | FFFFFFFF | DE000000 |
| PhoneTextBoxReadOnly                              | 77000000 | 2E000000 |
| PhoneTextCaret                                    | FF000000 | DE000000 |
| PhoneRadioCheckBox                                | FF000000 | BFFFFFFF |
| PhoneRadioCheckBoxDisabled                        | 66FFFFFF | 00000000 |
| PhoneRadioCheckBoxCheck                           | FFFFFFFF | DE000000 |
| PhoneRadioCheckBoxCheckDisabled                   | 66000000 | 4D000000 |
| PhoneRadioCheckBoxBorder                          | FFFFFFFF | FF000000 |
| PhoneRadioCheckBoxPressed (PTM sets on OS 7 only) | FFFFFFFF | 00000000 |
| PhoneRadioCheckBoxPressedBorder                   | FFFFFFFF | DE000000 |
| PhoneTextLowContrast                              | 73FFFFFF | 40000000 |
| PhoneTextMidContrast                              | 99FFFFFF | 73000000 |
| PhoneTextHighContrast                             | FFFFFFFF | DE000000 |
| PhoneDark/LightThemeOpacity                       | 1 / 0    | 0 / 1    |

Several dark-theme rows look surprising (e.g. PhoneRadioCheckBox FF000000 on a black page, PhoneTextBoxSelectionForeground absent); verify against a real `ThemeResources.xaml` before relying on the TextBox/RadioCheckBox rows.

Accent colours:

| Name (7.5)              | Hex                                                                          | Tag                                         |
| ----------------------- | ---------------------------------------------------------------------------- | ------------------------------------------- |
| blue (default)          | 1BA1E2                                                                       | [X] PTM; RGB 27,161,226 [2] jerrynixon blog |
| brown                   | A05000                                                                       | [X]; [2]                                    |
| green                   | 339933                                                                       | [X]; [2]                                    |
| lime                    | A2C139                                                                       | [X]; [2]                                    |
| magenta                 | D80073                                                                       | [X]; [2]                                    |
| mango                   | F09609                                                                       | [X]; [2]                                    |
| pink                    | E671B8                                                                       | [X]; [2]                                    |
| purple                  | A200FF                                                                       | [X]; [2]                                    |
| red                     | E51400                                                                       | [X]; [2]                                    |
| teal                    | 00ABA9                                                                       | [X]; [2]                                    |
| + 1 operator/OEM colour | e.g. PTM lists NokiaBlue 1080DD, OrangeUK F7610A, O2Blue 31AFE1, Gray 4B4B4B | [X]                                         |

Source for the RGB column: https://blog.jerrynixon.com/2011/12/mango-sample-resources-part-2-colors.html (Dec 2011, "10 standard accent colors").

7.0 -> 7.5 changes: MSDN is quoted as saying "#FFF09609 (previously orange) is named mango in Windows Phone OS 7.1" [2] (search snippet of ff769545). Windows Central reported lime and magenta changed in Mango [2] (https://www.windowscentral.com/accent-color-changes-mango-no-your-eyes-arent-playing-tricks, not opened). 7.0 values magenta FF0097 and lime 8CBF26 [U]; other eight unchanged [U].

Context menu surface: opaque white with black border in dark theme, opaque black with white border in light theme ("according to spec" comment) [S] TK `ContextMenu.cs` 495-512; menu text uses `PhoneBackgroundBrush`.

---

## 6 Controls

Toolkit-templated controls [S] (`WP7/Themes/Generic.xaml` unless noted):

| Control                | Spec                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ToggleSwitch           | Switch hit area 136 x 95. Track 89 x 34: outer border 3 px `PhoneForegroundBrush`, then 4 px gap in `PhoneBackgroundBrush`, fill = accent (`SwitchForeground`) with a 77 x 20 background-coloured cover that slides away when on. Thumb 28 x 38 (taller than track), `PhoneForegroundBrush` fill, 4 px background-coloured side borders, margin -4,0. Travel 69 px. Outer layout margin 12,5,36,42. Disabled: opacity 0.3, fill and thumb -> foreground colour                   |
| ListPicker             | Background and border `PhoneTextBoxBrush`, border 3, margin 12 (touch overhang), min row height 46, item padding 8,10. Expanded ("Highlighted"): background `PhoneTextBoxEditBackgroundColor`, border `PhoneTextBoxEditBorderBrush`; selected item text = accent. Disabled: transparent background, border + text `PhoneDisabledBrush`. Header above, margin 0,0,0,8. More than 5 items -> full-screen page on `PhoneChromeBrush` with tilt-enabled items, list margin 24,12,0,0 |
| ContextMenu            | Padding 0,18,0,28; item padding 25,10,0,10; disabled item opacity 0.5; separator 3 px high, margin 20,4; 2 px top/bottom edge lines; colours per section 5; page behind zooms to 0.94; opened by tap-and-hold [U]                                                                                                                                                                                                                                                                |
| CustomMessageBox       | Docked to top, full width (480), background `PhoneChromeBrush`, covers the system tray area; text margins 24 left/right (title 24,16,24,-6; caption 24,8,24,0; message 24,11,24,0); two equal-width buttons at the bottom, margins 12,0,0,12 and 0,0,12,12; text left-aligned; tilt enabled on buttons                                                                                                                                                                           |
| Date/Time picker page  | Full page on `PhoneChromeBrush`, 32 px system-tray placeholder; three LoopingSelectors 148 wide, items 148 x 148 with 6 margin, 2 px `PhoneInactiveBrush` item border; selected item filled: `PhoneInactiveBrush` in WP7 templates (TK and TK11), `PhoneAccentBrush` in the WP8 template. (The full-mode ListPicker page declares app bar buttons "DONE" / "CANCEL" with check / cancel icons, `IsVisible="False"` in the XAML)                                                  |
| PerformanceProgressBar | see 1.8; padding 12,0; not hit-testable                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| HubTile                | see 1.7                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

System controls (Button, TextBox, CheckBox, RadioButton, Slider, ProgressBar, MessageBox): the SDK default templates (`System.Windows.xaml`) and the UI Design & Interaction Guide PDF were **not obtained**. From the official WP8-revision design pages [M]:

| Control        | Guidance                                                                                                                                                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button         | "usually rectangular"; "should never include more than two words"; text "concise and typically be a verb"; states normal / inactive / pushed; usually only one or two buttons shown at once (DL hh487169)                                                         |
| App bar        | see section 4; no in-app Back/Home/Close buttons; no floating buttons (DL hh202889)                                                                                                                                                                               |
| Panorama       | wraps last -> first; app bar should be Minimized mode; no nested Pivot or scrolling/panning controls inside; title should move slower than content and slower than the background art; section titles plain text; background dark/soft/low-contrast (DL hh202912) |
| Pivot          | horizontal pan + flick, built in (DL ff941098; no numeric guidance on the page)                                                                                                                                                                                   |
| Settings pages | apply changes immediately, no confirm dialog; no more than two pages (DL hh202889)                                                                                                                                                                                |
| Tiles          | avoid gradients, bevels, shadows, rounded corners, 3D type, black or white backgrounds; counter uses system font and user's accent colour (DL hh202884)                                                                                                           |

Recalled WP7 default-template details, all [U]:

| Control                 | Recalled behaviour                                                                                                                                                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                  | transparent fill, 3 px `PhoneForegroundBrush` border, no corner radius, SemiBold 25.333 text, padding 10,3,10,5, 12 px invisible touch overhang. Pressed: fill = foreground colour, text = background colour (inverted; accent fill arrived in WP8). Disabled: border and text `PhoneDisabledBrush` |
| TextBox                 | fill `PhoneTextBoxBrush`, 3 px border same colour; focused: `PhoneTextBoxEditBackground` fill, edit border; text `PhoneTextBoxForeground`                                                                                                                                                           |
| CheckBox / RadioButton  | 32 px box/circle with 3 px border, 12 px overhang; check glyph / dot in `PhoneRadioCheckBoxCheckBrush`; pressed = `PhoneRadioCheckBoxPressedBrush` fill                                                                                                                                             |
| Slider                  | 12 px track in `PhoneContrastBackground`-ish tint, accent fill, no thumb knob (thin block)                                                                                                                                                                                                          |
| Determinate ProgressBar | 4 px high, accent on 10%-opacity accent track                                                                                                                                                                                                                                                       |
| MessageBox              | same look as CustomMessageBox above (chrome background, top-docked, swivel in/out)                                                                                                                                                                                                                  |
| Casing                  | page/pivot/panorama titles lowercase; app title above page title UPPERCASE small SemiBold; pivot headers lowercase; app bar labels and menu items lowercase; buttons lowercase; text left-aligned                                                                                                   |

---

## 7 Principles & voice

Metro principles as named by Microsoft (KRUZ, official Windows Phone Developer Blog, 2011-02-17; wording via summarising fetch [X]):

| Principle                   | Explanation quoted from the post                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Clean, Light, Open and Fast | "makes the UI feel smart, open, fast, and responsive."                                                             |
| Alive in Motion             | "Motion gives character to a UI, but also communicates the navigation system."                                     |
| Celebrate Typography        | "Type is information, type is beautiful."                                                                          |
| Content, Not Chrome         | "It's the content on the phone that people want, not the buttons."                                                 |
| Authentically Digital       | "A user interface is created of pixels, so in Metro we try to avoid using the skeumorphic shading and glossiness." |

MSDN "General design principles for Windows Phone" [M] (https://learn.microsoft.com/en-us/previous-versions/visualstudio/hh202906(v=vs.105), dated 2012-07-25): Metro "is typified by clean, uncluttered application screens that operate quickly, minimize typing, and surface new information automatically." Its "Be" list: Be Modern ("undecorated, free of chrome elements, and minimally designed... the content is the interface"); Be "On the Go" Capable; Be Clean; Be in Motion ("screens should feel light to the touch and animations should subtly inform the user about navigation and operations"); Be Simple, Readable, and Minimalistic; Be Consistent; Be Authentic; Be Innovative.

### 7.1 Design library, second pass (2026-12-03)

Read through a page-to-markdown fetch [M] after the first pass; quotes are verbatim. All URLs are under `https://learn.microsoft.com/en-us/previous-versions/windows/apps/` except hh202906 (under `/previous-versions/visualstudio/`). hh202906 is dated 2012-07-25, is marked preliminary, and speaks of Silverlight and XNA; the control pages each say "This article is for Windows Phone 8 developers."

hh202906, "General design principles for Windows Phone". Eight principles: Be Modern; Be "On the Go" Capable; Be Clean; Be in Motion; Be Simple, Readable, and Minimalistic; Be Consistent; Be Authentic; Be Innovative. It contains no numbers. Lines used by the style guide:

| Principle                             | Quote                                                                                                                                                                                                                                                    |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Be Modern                             | "Modern design in a touch application is undecorated, free of chrome elements, and minimally designed. In Windows Phone, the content is the interface" ... "Design simply, and make ample use of empty space, which can be conducive to clarity."        |
| Be "On the Go" Capable                | "Applications should surface new information without taps and make use of proper notifications." ... "Place a minimal amount of data entry on any form that you require."                                                                                |
| Be Clean                              | "Use space around controls and content and make labels succinct."                                                                                                                                                                                        |
| Be in Motion                          | "screens should feel light to the touch and animations should subtly inform the user about navigation and operations. Keep the user moving by making the necessary course of action clear, and making it obvious what is 'tappable' and what is static." |
| Be Simple, Readable, and Minimalistic | "Present to the user only what is absolutely necessary." ... "Minimize the number of controls in the UI and make sure they are intuitive and clearly labeled."                                                                                           |
| Be Consistent                         | "the manner of interaction needs to be consistent within and across applications."                                                                                                                                                                       |
| Be Authentic                          | "While remaining clean and modern, your application should also employ its own color scheme and high-quality visual elements"                                                                                                                            |

Control and indicator pages:

| Page                         | Concrete content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, hh487169             | "should never include more than two words"; text "concise and typically be a verb"; "only one or two Button controls should be exposed to the user at the same time"; states "normal, inactive, and pushed". No sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| CheckBox, hh202897           | "supports rest, press, and disabled states for both selected and cleared settings. There is no visible focus state."; text limited to "a one- or two-line format"; avoid the indeterminate state. No sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| RadioButton, hh202881        | "between two and seven options"; more than eight -> single-select ListBox; "make button labels at least 12 pixels in height". No control size                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Slider, hh202877             | track "a straight line", thumb "a selector that slides along the track"; "Don't change the size of the thumb from the default size"; fewer than four discrete values -> RadioButtons; "If you disable a Slider control, also disable any associated labels." No sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| TextBox, hh202916            | "a fixed-height, rectangular block of editable text"; disabling it should "also disable any associated labels, instruction labels, and Button controls". No sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| PasswordBox, hh202898        | shows each character "only for an instant" before bullets. No sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ProgressBar, hh202917        | "Use labels with gerunds, or -ing verbs" while advancing; past participles when stopped; "important ProgressBar controls appear at the top of the screen". No thickness                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| App bar, hh202884            | "fixed at 72 pixels"; "up to four" icon buttons; icons "48 x 48 pixels", glyph within "a 26 x 26 area square"; opacity "0, 0.5, and 1"; menu "limited to five" items; item text "between 14 to 20 characters". No menu type size                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Toast, hh202884              | "an opaque bar in the accent color at the top of the screen", "a scaled-down version of the app icon in the left corner"; "one bolded title and one normal subtitle"; "displayed for 10 seconds". No height                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Tiles, hh202884 and jj662929 | "small, medium, and wide"; medium and wide "are of equal height"; counter "uses the system font", "is always the accent color that the user has selected"; "Make your foreground icon white"; avoid black or white tile backgrounds. No pixel sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Other, hh202884              | status bar clock "32 pixels high in portrait mode and 72 pixels wide in landscape mode"; scroll indicators "fade from view after one second"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Motion, hh202871             | Easing named, no numbers: "Logarithmic. If an object is entering the screen, it uses a Logarithmic easing, sliding to a nice, easy stop."; "Exponential. If an object is leaving the screen, it uses an Exponential easing, which builds tension and then quickly flies the object off."; "SCurve. When Logarithmic easing feels too jarring, SCurve easing is can be used larger moves on the screen." Rules: "Make sure motion serves a purpose in your app."; "Each animation serves a purpose, and gets out of the way quickly."; "Each animation is part of the system, and no animation should stand out as different."; "Animations appear in 2.5 dimensions, not 3-D"; "if an object expands on a page, it should expand the page downward in an animated way"; "The most prevalent method for touch feedback on Windows Phone is the tilt effect." Names Turnstile, Tilt and Panoramic Entrance; no durations, angles or distances |
| TextBlock, hh202894          | No font, size, weight, casing or alignment rules. "use succinct and clearly legible words or labels"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Theme, hh202878              | "The default theme is a dark background with the blue accent color"; "two background colors, dark or light, and several accent colors"; carriers may add one accent; "Use loud colors sparingly, and if you can't decide on a color, default to neutral or monochromatic tones."; "discreet, high-contrast color combinations". Accent names are in an image, not read; no hex, opacity, chrome or disabled values                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

The index (hh202915) has no page for ToggleSwitch, ListPicker, MessageBox or ContextMenu, and no page on layout, margins or touch targets. Not read in this pass: HyperlinkButton hh202899, ListBox hh202882, ScrollViewer hh202907, Design resources ff637515, and the tilt how-to ff941108.

**Result for the open dimensions:** check box size, radio button size, slider track and thumb, determinate progress bar thickness, text box padding, app bar menu type size and toast height are not stated anywhere in the pages read. They remain [U].

Voice / text rules found in primary sources:

| Rule                                                                                                                                 | Tag                     |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| Button text: max two words, concise, typically a verb                                                                                | [M]                     |
| App bar text hints short, not fully descriptive ("flip", not "flip horizontally")                                                    | [M]                     |
| Minimum text 15 pt; use size/colour/weight for hierarchy instead of borders                                                          | [M]                     |
| "Be sparing with graphics... use content and typography for visual appeal, and never use visual elements that are purely decorative" | [M] DL hh202884         |
| Toolkit app bar labels are written "DONE" / "CANCEL" in XAML (shell renders them lowercase)                                          | XAML [S]; rendering [U] |
| Lowercase headers, UPPERCASE app title                                                                                               | [U] (section 6)         |

---

## 8 Screenshot URLs

None of these images were opened; URLs come from page markup or search results.

| URL                                                                                                                                   | What                                                                                                    | Tag |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --- |
| https://upload.wikimedia.org/wikipedia/en/9/97/WP7_screenshot.webp                                                                    | WP7 Start screen (Wikipedia "Windows Phone 7" infobox)                                                  | [X] |
| https://en.wikipedia.org/wiki/File:Music%2BVideo_hub_on_Windows_Phone_7.jpg                                                           | Music+Videos hub panorama (file page inferred from thumbnail URL)                                       | [X] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202912.oem_oemmoappdevguide_peoplepan(en-us,vs.105).png     | People hub panorama (MSDN Panorama guidelines figure; absolute URL built from the page's relative path) | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202912.oem_oemmoappdevguide_pictpan(en-us,vs.105).png       | Pictures hub panorama with thumbnails                                                                   | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202912.ui_panorama_04(en-us,vs.105).png                     | Annotated parts of a Panorama (title, section title)                                                    | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202884.ux_interactions_appbarmenu(en-us,vs.105).png         | App bar with menu expanded                                                                              | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202884.ux_interactions_appbar(en-us,vs.105).png             | App bar with icon buttons                                                                               | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202884.ux_interactions_statusbar(en-us,vs.105).png          | Status bar                                                                                              | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202884.ux_interactions_toastnotifications(en-us,vs.105).png | Toast notification                                                                                      | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh202889.ux_interactions_systemsettings(en-us,vs.105).png     | System settings page (pivot-style list, toggles)                                                        | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/ff941098.ap_design_pivot_control(en-us,vs.105).png            | Pivot control diagram                                                                                   | [M] |
| https://learn.microsoft.com/en-us/previous-versions/windows/apps/images/hh487169.ux_button(en-us,vs.105).png                          | Button controls                                                                                         | [M] |
| https://www.networkworld.com/slideshows/2010/021710-windows-phone-7.html                                                              | 18 early WP7 screenshots (Start, hubs, Office), linked from an MSDN blog                                | [2] |
| https://www.windowscentral.com/windows-phone-7-series-screen-shots                                                                    | Early WP7 Series screenshot gallery                                                                     | [2] |

Not found: message box, list picker, toggle switch screenshots.

---

## 9 Gaps / unverified

| Gap                                                                             | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shell access lost mid-run                                                       | After the toolkit and decompiled sources were downloaded, every shell command was refused (the session moved into a git worktree; this agent's working directory was pinned to the main checkout). Everything after that was fetched with a page-to-markdown tool, so **no further raw files could be saved**, and `raw/_clones/*` still contain their `.git` folders and sample binaries                                                              |
| UI Design and Interaction Guide for WP7 (v2.0 / v2.1 PDF)                       | Not obtained. `go.microsoft.com/fwlink/?LinkID=183218` now redirects to bing.com; guessed download.microsoft.com English URLs 404; the zh-TW v2.0 PDF exists (https://download.microsoft.com/download/8/e/3/8e3124fc-a176-4b95-bd75-fd12fb490f4a/ui_design_and_interaction_guide_for_windows_phone_7_v2.0_zh_tw.pdf) but exceeds the fetch tool's 10 MB limit; a mirror (70percentpure.be) returned 403; web.archive.org is blocked for the fetch tool |
| "Windows Phone Design System - Codename Metro" brochure                         | Not obtained; principles taken from KRUZ instead                                                                                                                                                                                                                                                                                                                                                                                                       |
| SDK `ThemeResources.xaml` and default control templates (`System.Windows.xaml`) | Not obtained. Colours come from PTM [X]; system control visuals are [U]. A `gh search code` for `PhoneRadioCheckBoxPressedBorderColor` or `PhoneButtonBase` would likely find them                                                                                                                                                                                                                                                                     |
| MSDN design pages are WP8 revisions                                             | The `v=vs.92` (WP7.1) revisions were not found; touch-target, app bar and status bar numbers are believed unchanged from WP7 but that is not verified                                                                                                                                                                                                                                                                                                  |
| MSDN theme page: PhoneBorderBrush, PhoneInactive etc.                           | Present in PTM and in toolkit XAML, absent from the WP8 doc table                                                                                                                                                                                                                                                                                                                                                                                      |
| Accent hex for 7.0 vs 7.5                                                       | Only the 7.5 set is sourced; 7.0 magenta/lime values are [U]                                                                                                                                                                                                                                                                                                                                                                                           |
| Start screen metrics                                                            | 173 x 173 corroborated; 356 x 173 wide tile, 12 px gutter, tile press/flip/cycle timings, count badge geometry all unsourced                                                                                                                                                                                                                                                                                                                           |
| Shell (OS-level) motion                                                         | App launch/exit turnstile, Start-screen tile feather, live-tile flip of the real shell are native code; the toolkit values above are Microsoft's XAML _reproductions_ of them, not the shell's own numbers                                                                                                                                                                                                                                             |
| Pivot/Panorama version                                                          | Decompile is AssemblyVersion 7.0.0.0; I did not confirm whether it is the 7.0 or 7.1 (Mango) build, nor diff against a second decompile. Gesture thresholds (`Gestures_GestureHelper.cs`, `Gestures_ManipulationGestureHelper.cs`) are saved in raw but were not read                                                                                                                                                                                  |
| Easing formulas                                                                 | Quadratic/Cubic/Quartic/Quintic/Sine/Circle are [U]; Elastic/Bounce not looked up; all WPF-source rows came through a summariser [X]                                                                                                                                                                                                                                                                                                                   |
| ContextMenu close                                                               | Closed state is instant in XAML; the reverse page-zoom code path was not read                                                                                                                                                                                                                                                                                                                                                                          |
| Feather BackwardOut opacity target                                              | Not read (lines 1040-1050 of `TurnstileFeatherEffect.cs`); ForwardOut's is 0                                                                                                                                                                                                                                                                                                                                                                           |
| Screenshot URLs                                                                 | None opened or verified to load                                                                                                                                                                                                                                                                                                                                                                                                                        |
