function getFormatLabel(id, format) {
  return format.label ?? id.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function normalizeBookPackage(manifest) {
  const { book } = manifest;
  const usesTrackedSaraAssets =
    book.slug === "sara-and-the-little-fairy";
  const basePath = usesTrackedSaraAssets
    ? "/book"
    : `/books/${book.slug}/v${manifest.build.version}`;
  const formats = Object.entries(book.formats)
    .filter(([, format]) => format.enabled)
    .map(([id, format]) => ({
      id,
      label: getFormatLabel(id, format),
      price: format.pricePaise,
      description: format.description,
    }));
  if (!formats.length) {
    throw new Error(`Book "${book.slug}" must have at least one enabled format.`);
  }
  const coverColors = book.coverColors.map(({ id, label, color }) => ({
    id,
    label,
    color,
  }));
  const choices = Object.fromEntries(
    Object.entries(manifest.choices).map(([id, choice]) => [
      id,
      {
        label: choice.label,
        options: choice.options.map(({ id: optionId, label, code, swatch }) => ({
          id: optionId,
          label,
          code,
          color: swatch,
        })),
      },
    ]),
  );
  const characters = manifest.characters.map((character) => {
    const appearanceChoices = character.choices.map((id) => ({
      id,
      label: choices[id].label,
      options: choices[id].options,
    }));
    const choiceOptions = Object.fromEntries(
      appearanceChoices.map(({ id, options }) => [id, options]),
    );
    const genderLabelStyle =
      character.genderLabelStyle ??
      (["adult", "male", "female"].includes(character.gender) ? "adult" : "child");
    const gender = ["child", "adult"].includes(character.gender)
      ? "both"
      : character.gender;

    return {
      ...character,
      gender,
      genderLabelStyle,
      appearance: character.choices,
      choices: appearanceChoices,
      skinTones: choiceOptions.skinTone ?? [],
      hairColours: choiceOptions.hairColour ?? [],
      hairStyles: choiceOptions.hairStyle ?? [],
    };
  });
  const pages = manifest.pages;
  const galleryImages = usesTrackedSaraAssets
    ? [
        { src: "/book/H1_S1_HC1/H1_S1_HC1/1.jpg", alt: "Illustration from Sara and the Little Fairy, page 1" },
        { src: "/book/H1_S1_HC1/H1_S1_HC1/2.jpg", alt: "Illustration from Sara and the Little Fairy, page 2" },
        { src: "/book/H1_S1_HC1/H1_S1_HC1/3.jpg", alt: "Illustration from Sara and the Little Fairy, page 3" },
        { src: "/book/H1_S1_HC1/H1_S1_HC1/4.jpg", alt: "Illustration from Sara and the Little Fairy, page 4" },
        { src: "/book/H1_S1_HC1/H1_S1_HC1/5.jpg", alt: "Illustration from Sara and the Little Fairy, page 5" },
      ]
    : book.galleryImages.map((image) => ({
        ...image,
        src: `${basePath}/${image.src}`,
      }));

  return {
    id: book.id,
    slug: book.slug,
    build: manifest.build,
    title: book.title,
    titleTemplate: book.titleTemplate,
    description: book.description,
    ageGroup: book.ageGroup,
    recipients: book.recipients ?? [],
    theme: book.theme,
    occasions: book.occasions,
    priceFrom: Math.min(...formats.map((format) => format.price)),
    featured: book.featured ?? false,
    published: book.published ?? false,
    coverImage: usesTrackedSaraAssets
      ? "/CoverBook.jpg"
      : `${basePath}/${book.coverImage}`,
    galleryImages,
    cover: coverColors[0],
    coverColors,
    formats,
    characters,
    canvas: manifest.canvas,
    choices,
    variants: manifest.variants,
    portraitArt: manifest.portraitArt,
    fonts: manifest.fonts.map((font) => ({
      ...font,
      family: font.family,
      web: font.web ? `${basePath}/${font.web}` : null,
    })),
    pages,
    storyPages: pages.map((page) => ({
      id: page.id,
      artwork: page.number,
      text: page.storyText ?? "",
    })),
    artwork: {
      root: usesTrackedSaraAssets ? "/book" : `${basePath}/art/preview`,
      variantFolder: usesTrackedSaraAssets ? "{variant}/{variant}" : "{variant}",
      pageFile: usesTrackedSaraAssets ? "{page}.jpg" : "{page}.webp",
      portraitFile: manifest.portraitArt
        ? usesTrackedSaraAssets
          ? "/book/{variant}/{variant}/{variant}.jpg"
          : `${basePath}/${manifest.portraitArt.preview}`
        : "",
    },
  };
}

