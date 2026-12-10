"""One-off: install the nginx site for mil.tt2.li and issue the certificate.

Run after tools/ship.py deploy.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ship

ROOT = ship.ROOT
CONF = os.path.join(ROOT, "deploy", "mil.tt2.li.conf")


def put(client, local, remote):
    sftp = client.open_sftp()
    sftp.put(local, remote)
    sftp.close()


def main():
    ship.load_secrets()
    client = ship.connect()

    put(client, CONF, "/etc/nginx/sites-available/mil.tt2.li")
    ship.ssh(
        client,
        "ln -sf /etc/nginx/sites-available/mil.tt2.li "
        "/etc/nginx/sites-enabled/mil.tt2.li",
    )
    ship.ssh(client, "nginx -t")
    ship.ssh(client, "systemctl reload nginx")
    ship.ssh(client, "curl -sI http://mil.tt2.li | head -3")

    ship.ssh(
        client,
        "certbot --nginx -d mil.tt2.li --non-interactive --agree-tos "
        "--redirect --keep-until-expiring",
        check=False,
    )
    ship.ssh(client, "nginx -t && systemctl reload nginx")
    ship.ssh(client, "curl -sI https://mil.tt2.li | head -5")
    client.close()


if __name__ == "__main__":
    main()
