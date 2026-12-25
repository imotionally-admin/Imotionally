function getFormatLabel(id, format) {
  return format.label ?? id.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function normalizeBookPackage(manifest) {
  const { book } = manifest;
  const basePath = `/books/${book.slug}/v${manifest.build.version}`;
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
  const galleryImages = book.galleryImages.map((image) => ({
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
    coverImage: `${basePath}/${book.coverImage}`,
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
      root: `${basePath}/art/preview`,
      variantFolder: "{variant}",
      pageFile: "{page}.webp",
      portraitFile: manifest.portraitArt
        ? `${basePath}/${manifest.portraitArt.preview}`
        : "",
    },
  };
}

