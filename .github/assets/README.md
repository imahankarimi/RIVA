# Repository assets

Static assets used for the GitHub repository presentation. They are not part of
the application build and are not shipped to users.

| File | Purpose |
|---|---|
| `social-preview.png` | 1280×640 social preview image for the repository (upload in GitHub settings) |
| `social-preview.html` | Source layout for the preview image; edit and re-render to regenerate the PNG |
| `riva-symbol.svg` | RIVA symbol used in the preview layout |
| `riva-wordmark.svg` | RIVA wordmark used in the preview layout |

## Setting the social preview

GitHub does not read the social preview from the repository. It must be
uploaded once in the repository settings:

1. Open the repository on GitHub → **Settings** → **General**.
2. Under **Social preview**, click **Edit** and upload `social-preview.png`.

The image uses the RIVA palette: near-black background, ivory type, and the
lavender accent `#A8B9F5`. Regenerate it by rendering `social-preview.html` at
1280×640 and saving the result as `social-preview.png`.
