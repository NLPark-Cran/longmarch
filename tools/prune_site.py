"""Remove files from the live site that the deploy no longer ships.

sync keeps the deploy simple (plain sftp puts, no rsync on the server), so stale
assets have to be reaped explicitly. This lists what is actually there and
deletes anything not in the local publish tree.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ship

REMOTE = "/var/www/mil.tt2.li"
LOCAL = os.path.join(ship.ROOT, "publish")


def local_paths():
    out = set()
    for base, _dirs, files in os.walk(LOCAL):
        for name in files:
            full = os.path.join(base, name)
            out.add(os.path.relpath(full, LOCAL).replace("\\", "/"))
    return out


def remote_paths(client):
    listing = ship.ssh(client, "find %s -type f | sort" % REMOTE)
    return {
        line[len(REMOTE) + 1:]
        for line in listing.splitlines()
        if line.startswith(REMOTE + "/")
    }


def main():
    ship.load_secrets()
    client = ship.connect()
    keep = local_paths()
    there = remote_paths(client)
    stale = sorted(there - keep)
    if not stale:
        print("nothing stale")
        client.close()
        return
    for path in stale:
        ship.ssh(client, "rm -f %s/%s" % (REMOTE, path))
        print("removed", path)
    ship.ssh(client, "du -sh %s" % REMOTE)
    client.close()


if __name__ == "__main__":
    main()
