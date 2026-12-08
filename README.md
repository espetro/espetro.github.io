# My own site

Hi!

## Adding an item

The explorer reads `astro:content` collections only. Adding one folder or file is enough; no component, script or style needs the item id.

### Work

- Run `pnpm works:new <owner/repo | id>` or add `content/works/<id>/index.md` with the required frontmatter.
- Set `draft: true` to keep it out of the explorer.
- Card art belongs in the same folder as `preview.still` and, when available, `preview.tall`; use `hero` for the poster headline when there is no capture.

### Upstream repo

- Add `content/upstream/<owner-repo>/index.md` with `repo`, `description`, `stack`, `preview.still` and `avatar`.
- The markdown body is the contribution note; `preview.tall` and `rank` are optional.
- Stars and contribution counts are generated data joined from `src/data/upstream.json` and `src/data/contributions.json`, not frontmatter.

### Log entry

- Add a post as `content/blog/<id>.md` or `content/blog/<id>/index.mdx` with title, date, description and tags.
- Published post ids are immutable because they are also URLs and Giscus discussion terms.
- Add a short note as `content/notes/<id>.md` with a date and optional `project` or `link`; its first heading becomes the title.

## License

This project is licensed under the [Functional Source License, Version 1.1](https://fsl.software/).
After the change date listed in `fsl-1.1-MIT.metadata.yaml`, each version
additionally becomes available under the MIT License.

© 2026 Joaquin Terrasa