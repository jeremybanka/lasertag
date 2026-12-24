# Disc Press

An editor for DVDs, and the press that makes them.

It is a server and a page. The server keeps footage and discs, encodes, makes
images and burns them. The page is for anyone on the network: draw the menus,
cut the tracks, try the disc with a remote, then press it and watch the drives.

- **Menus** are drawn on a canvas. Drag, size by the corners, press `n` to snap
  to a grid, `g` to group and `shift g` to ungroup. A second press goes into a
  group, and Escape steps out.
- **Footage** on a menu comes from the tracks on the disc. Run along the strip
  to a frame, or choose a clip, and drag it onto the menu. It is a button, and
  leads to the chapter it is from.
- **Tracks** have chapters and subtitles, which can be read from an `.srt`.
  Subtitles have a shadow, set as in CSS: offset, blur, size, color and strength.
  Their `y` is where the last line ends, and more lines go up from there.
- **The player** goes from button to button as a player will, since the same
  table is pressed onto the disc.
- **Images** made somewhere else can be burned too: drop an `.iso` on the page. Or
  drop a folder, and what is in it is made into a disc of files that Windows has
  read since 95. It says so if a file has a name that such a disc has no room for.
- **Burning** shows every drive: what is in it, what it is writing and how far
  it has got. A burn waits for a blank disc, and is read back when it is done.

## Run it on Linux

It needs Node 24 or later, and these on the path:

```bash
apt install ffmpeg dvdauthor genisoimage xorriso
```

From this repository:

```bash
pnpm install
pnpm --filter disc-press run build
PRESS_PASSWORD=choose-one node apps/disc-press/dist/server/disc-press.js
```

The page is then at port 4600, for the user `press`. Without a password it
answers only the machine it is on. Whoever runs it has to be let write to the
drives, which on Debian is the group `cdrom`.

| Setting                         | What it is                                       |
| ------------------------------- | ------------------------------------------------ |
| `PRESS_DATA`                    | where it keeps things: `./press-data`            |
| `PRESS_PORT`                    | 4600                                             |
| `PRESS_PASSWORD`                | what a browser has to know, as the user `press`  |
| `PRESS_HOST`                    | the address it answers at                        |
| `PRESS_DRIVES`                  | which drives to use, as in `/dev/sr0,/dev/sr1`   |
| `BURNER_URL`, `BURNER_PASSWORD` | a celilo burner, to use its drives and not these |

`PRESS_DRIVES=stdio:/tmp/practice.img` is a file to practice on.

Asked to stop while it is writing a disc, it writes that disc to its end first.
A service manager should give it time to: see
[the unit](celilo/ansible/roles/disc_press/templates/disc-press.service.j2).

## Run it on celilo

[manifest.yml](manifest.yml) makes it a celilo module: a container that serves
the page at `https://discs.home.arpa/`. A container has no drives of its own, so
it hands images to the `burner` module, whose workers do.

1. Add `discs.home.arpa` to the `hostnames` of `caddy-internal`.
2. Set `burner_url` to the address of burner's controller, as in
   `http://192.0.2.10:3080`, and the secret `burner_password` to its
   `operator_password`.
3. Deploy it. The page's own password is `celilo module secret get disc-press
   operator_password`.

Footage, discs and images are on the container's own volume, and are not backed
up.

## Work on it

```bash
pnpm --filter disc-press run start   # the server, at 4600
pnpm --filter disc-press run dev     # the page, at 4601
pnpm --filter disc-press run test
```

`test:specs` drives the page in a browser, with programs that stand in for the
real ones. `test:press` presses a real disc with the real ones, burns it to a
file, and reads it back.

## License

[AGPL-3.0-or-later](LICENSE), unlike the rest of this repository.
