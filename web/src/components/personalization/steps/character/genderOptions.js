const GENDER_LABELS = {
  adult: [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
  ],
  child: [
    { value: "boy", label: "Boy" },
    { value: "girl", label: "Girl" },
  ],
};

const GENDER_VALUES = new Set([
  "male",
  "female",
  "boy",
  "girl",
  "none",
  "both",
]);

export function getCharacterGenderOptions(character) {
  const { gender, genderLabelStyle } = character;
  const labels = GENDER_LABELS[genderLabelStyle];

  if (!GENDER_VALUES.has(gender)) {
    throw new Error(
      `Invalid gender metadata "${gender}" for character "${character.id}".`,
    );
  }

  if (!labels) {
    throw new Error(
      `Invalid gender label style "${genderLabelStyle}" for character "${character.id}".`,
    );
  }

  const genderFamily = gender === "boy" || gender === "girl" ? "child" : null;
  const adultGender = gender === "male" || gender === "female";

  if (
    (genderFamily && genderLabelStyle !== genderFamily) ||
    (adultGender && genderLabelStyle !== "adult")
  ) {
    throw new Error(
      `Gender metadata does not match the label style for character "${character.id}".`,
    );
  }

  return labels.map((option) => ({
    ...option,
    disabled:
      gender === "none" || (gender !== "both" && option.value !== gender),
  }));
}

export function getInitialCharacterGender(character) {
  return ["male", "female", "boy", "girl"].includes(character.gender)
    ? character.gender
    : "";
}
