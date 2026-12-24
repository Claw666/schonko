# Schonko

The product page of my home media server: https://csongorkocsis.com/schonko/

One HTML file, one CSS file and one script, without a build step or anything from other sites. The light is WebGL.

To see it on your own computer:

```bash
python3 -m http.server 4173
```

The pictures of Control show my real page. The films in Stream are made up, and their posters use photos from the public domain (CC0). The names are on the page.

After a change to `style.css` or `page.js`, raise their `?v=` number in `index.html`. Cloudflare keeps the old file for hours.

The text is English in `index.html`. The Hungarian text is in `hu.json`, with the exact English text as the key, so change both. Raise its `?v=` in `index.html` and `page.js` too. `?lang=hu` opens the page in Hungarian.
