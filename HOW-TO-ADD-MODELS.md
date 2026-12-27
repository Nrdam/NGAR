# How to add a 3D model to the NextGenAR website

Each industry has its own folder at the root of this repository (Nrdam/NGAR):

| Folder | Page on the website |
|---|---|
| `Food & Beverage` | https://nrdam.github.io/NGAR/industries/food-beverage.html |
| `Jewelry & Watches` | https://nrdam.github.io/NGAR/industries/jewelry-watches.html |
| `Furniture & Decor` | https://nrdam.github.io/NGAR/industries/furniture-decor.html |
| `Fashion & Accessories` | https://nrdam.github.io/NGAR/industries/fashion-accessories.html |
| `Automotive` | https://nrdam.github.io/NGAR/industries/automotive.html |
| `Retail & E-Commerce` | https://nrdam.github.io/NGAR/industries/retail-ecommerce.html |
| `Art & Collectibles` | https://nrdam.github.io/NGAR/industries/art-collectibles.html |
| `Real Estate` | https://nrdam.github.io/NGAR/industries/real-estate.html |

## 1. Upload the model

1. Open the folder of the right industry on GitHub.
2. **Add file → Upload files**, drop your `.glb` file, then **Commit changes**.

The file name becomes the model's name on the website: `gold-ring.glb` shows as **Gold Ring**.
GitHub's website accepts files up to **25 MB**. For bigger files (up to 100 MB) use GitHub Desktop.

## 2. Wait about 5 minutes

GitHub then does everything by itself (tab **Actions → Update model catalog**):

- makes the preview image,
- makes the iPhone AR file (`.usdz`) and, if needed, an Android AR copy at real size,
- adds the model to `catalog.json`.

The website reads `catalog.json`, so the model then appears on its industry page with its
3D viewer, its **View in AR** button and its QR code. If the industry was marked
**Coming Soon**, it opens automatically in the menu as soon as it has its first model.
(Browsers may keep the old list for up to 10 minutes: refresh with Ctrl + F5.)

## 3. Optional: a name, a description and the real size

Next to `gold-ring.glb`, add a text file `gold-ring.json`:

```json
{
  "name": "Gold Ring",
  "type": "Rings",
  "description": "18-carat gold ring with a solitaire diamond.",
  "size": { "width": 0.022 }
}
```

- **type** groups models in the category list on the left of the page.
- **size** is the real size in **metres**, along one side: `width`, `height`, `depth` or `max`
  (the longest side). Without it, the model is shown in AR exactly as it was exported, so
  export it in metres, or a chair can appear 30 metres tall.

## Changing or removing a model

- Upload a new file with the **same name** to replace it.
- Delete the `.glb` (and its `.json`) to remove it from the website.

If something goes wrong, `catalog.json` lists the problem under `"problems"`.
Do not edit `catalog.json` or the `ar-files` folder by hand: they are rebuilt each time.
