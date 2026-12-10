"""Enable gzip for the terrain blob on the live mil.tt2.li site.

The served config already has the certbot certificate block in it, so this edits
in place instead of shipping the repo's pre-certbot file over the top.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ship

TARGET = "/etc/nginx/sites-available/mil.tt2.li"


def main():
    ship.load_secrets()
    client = ship.connect()

    ship.ssh(client, "cp %s %s.bak" % (TARGET, TARGET))
    ship.ssh(
        client,
        "sed -i 's#gzip_types application/javascript application/json;#"
        "gzip_types application/javascript application/json "
        "application/octet-stream;#g' %s" % TARGET,
    )
    ship.ssh(
        client,
        "sed -i 's#gzip_min_length 1024;#gzip_min_length 1024;\\n"
        "        gzip_comp_level 6;#' %s" % TARGET,
    )
    ship.ssh(client, "grep -n 'gzip' %s" % TARGET, check=False)
    ship.ssh(client, "nginx -t && systemctl reload nginx")
    ship.ssh(client, "curl -s -o /dev/null -w '%{size_download}' "
             "-H 'Accept-Encoding: gzip' https://mil.tt2.li/assets/terrain.bin")
    client.close()


if __name__ == "__main__":
    main()
