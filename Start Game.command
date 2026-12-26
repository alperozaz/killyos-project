#!/bin/bash
# Mac and Linux: double-click, or run it with bash. It starts the game on this computer and makes a link for friends.
cd "$(dirname "$0")" || exit 1
[ -f server/play.mjs ] || { echo "Unzip the whole folder first, then start this file from inside it."; read -r -p "Press Enter to close."; exit 1; }
V=v24.24.0; W="$HOME/Killyos Project World"; [ -d "$HOME/Dead Idle World" ] && W="$HOME/Dead Idle World"; TOOLS="${DEAD_IDLE_DATA:-$W}/tools"; NODE=node
if ! { command -v node >/dev/null && node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)'; } 2>/dev/null; then
  NODE="$TOOLS/node-$V"
  if [ ! -x "$NODE" ]; then
    case "$(uname -s)-$(uname -m)" in
      Darwin-arm64) F=darwin-arm64 H=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
      Darwin-x86_64) F=darwin-x64 H=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
      Linux-x86_64) F=linux-x64 H=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937 ;;
      Linux-aarch64) F=linux-arm64 H=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8 ;;
      *) echo "Install Node from nodejs.org, then start this again."; read -r -p "Press Enter to close."; exit 1 ;;
    esac
    echo; echo "  The game needs Node. Fetching it from nodejs.org (about 55 MB, only this once)."; mkdir -p "$TOOLS"; T="$TOOLS/node.tar.gz"
    if curl -fL --retry 2 --progress-bar -o "$T" "https://nodejs.org/dist/$V/node-$V-$F.tar.gz" && [ "$( (sha256sum "$T" 2>/dev/null || shasum -a 256 "$T") | cut -d' ' -f1)" = "$H" ] && tar -xzf "$T" -C "$TOOLS" --strip-components=2 "node-$V-$F/bin/node" && mv "$TOOLS/node" "$NODE"; then rm -f "$T"
    else rm -f "$T"; echo; echo "  That did not work. Check the internet connection and try again, or install Node from nodejs.org."; read -r -p "  Press Enter to close."; exit 1; fi
  fi
fi
{ "$NODE" server/play.mjs "$@" || read -r -p "  Press Enter to close."; exit; }
