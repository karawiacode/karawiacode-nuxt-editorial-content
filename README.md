# Editorial content for Nuxt 4

Install the packed release and add `extends: ['@nowara/editorial-content']` in the consuming app. Set a unique server-side `runtimeConfig.editorialContent.namespace` and environment per deployment. The layer supplies its own bounded Nitro storage mount, `editorialContentCache`. The app can override this mount and set `enabled`, `maxAge`, or `staleMaxAge` in seconds. The storage driver must support the app's deployment model.

The Projects example runs against a local WordPress-shaped HTTP fixture. Its list and detail API files register only the chosen section. The section supplies the content source ID, collection, fetch adapter, query normalization, and mapping. Pages choose the public URLs. The standalone handler handles public reads and leaves delivery headers to the host. Nowara supplies its own delivery and request-budget adapter around the same reader.

Run `node --test tests/*.test.js` before packaging. Use `npm pack` to create the installable release. In the example directory, install the tarball and Nuxt and run `npm run dev`, then open `/projects`. Release future fixes by incrementing the package version and updating each app's dependency.
# nuxt-editorial-content
# nuxt-editorial-content
