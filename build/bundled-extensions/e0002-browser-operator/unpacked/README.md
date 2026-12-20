# E0002 Browser Operator

Manifest V3 extension, same product shape as E0001. Stealth loads this folder on profile launch.

- On every http(s) page, sets `data-e0002` so a platform tool can see the operator. Page actions still go through the P0003 CDP port.
- On `muse.ai`, clicks **Allow once** when Muse asks to send a Group Feed scan to `sb-api.infi28.com`.
- On a Facebook group page that this account has not joined, clicks **Join**. If a membership-question dialog is open, fills it with “Following this group for work updates.” and submits that dialog only.
