# TAK Server

## Documentation

- [TAK Server Configuration Guide](https://github.com/TAK-Product-Center/Server/blob/main/src/docs/TAK_Server_Configuration_Guide.pdf) — upstream's administrator guide (PDF). Skip its installation, Docker and certificate-script chapters: this package does those for you.

## What you get on StartOS

A private TAK Server for your team's ATAK (Android), iTAK (iOS) and WinTAK (Windows) apps: shared positions, chat, markers, routes, mission packages and files.

- **TAK Clients** is the address the apps connect to.
- **Web Admin** is where you manage TAK Server in a browser.
- **Certificate API** is used by the apps for data sync and file sharing.

Every app connects with its own client certificate. The package runs its own certificate authority and gives you a ready-made connection package for each person, so you never run TAK's certificate scripts.

TAK Server needs about 2.5 GB of free memory.

## Getting set up

1. Run **Set Admin Password** and save the password it shows. TAK Server cannot start until you do.
2. Start TAK Server. The first start takes a few minutes.
3. Decide where your team's devices will reach the server from, and make sure that address is enabled on the **TAK Clients**, **Web Admin** and **Certificate API** interfaces. On your home network the LAN address works. Away from home, use a domain or public address with ports 8089, 8443 and 8446 forwarded, or a VPN back to your network.
4. For each person, run **Add User**. Pick the server address their device will use, then download the connection package (a `.zip`). It contains their private key, so send it to them privately.
5. Import the package on their device:
   - **ATAK**: open the `.zip` from the device's files, or use *Import* and select it. The server connection appears and connects.
   - **iTAK**: *Settings → Network → Servers → +*, then *Upload Server Package* and select the `.zip`.
   - **WinTAK**: *Settings → Network Preferences → Manage Server Connections*, then import the `.zip`.
6. Open **Web Admin** and sign in as `admin` with your password. Your browser warns about the certificate until you trust it: run **Download CA Certificate** and add it to your browser or system as a trusted authority.

## Managing your team

- **Groups**: people only see each other when they share a group. Leave the group empty in **Add User** to put everyone together.
- **A second device** for the same person: on the new device, add a server with *Enroll for client certificate*, using the username and enrollment password from **Add User**. The device must trust the CA first: import the connection package or the certificate from **Download CA Certificate**.
- **Lost device or departed member**: run **Remove User**. It revokes their certificates and restarts TAK Server, which disconnects everyone for about two minutes. A certificate they got by password enrollment stays valid until it expires, up to a year.
- **Backups** include the certificate authority, so restoring keeps every connection package working.
