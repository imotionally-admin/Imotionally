import { describe, expect, it } from "vitest";
import {
  getCharacterGenderOptions,
  getInitialCharacterGender,
} from "./genderOptions";

describe("character gender metadata", () => {
  it("uses child labels and locks the unsupported option for a single-gender child", () => {
    const character = {
      id: "c1",
      gender: "girl",
      genderLabelStyle: "child",
    };

    expect(getCharacterGenderOptions(character)).toEqual([
      { value: "boy", label: "Boy", disabled: true },
      { value: "girl", label: "Girl", disabled: false },
    ]);
    expect(getInitialCharacterGender(character)).toBe("girl");
  });

  it("leaves both adult options enabled and awaiting a user selection", () => {
    const character = {
      id: "c2",
      gender: "both",
      genderLabelStyle: "adult",
    };

    expect(getCharacterGenderOptions(character)).toEqual([
      { value: "male", label: "Male", disabled: false },
      { value: "female", label: "Female", disabled: false },
    ]);
    expect(getInitialCharacterGender(character)).toBe("");
  });

  it("ghosts both choices for a character without an applicable gender", () => {
    const character = {
      id: "dog",
      gender: "none",
      genderLabelStyle: "adult",
    };

    expect(
      getCharacterGenderOptions(character).every(({ disabled }) => disabled),
    ).toBe(true);
    expect(getInitialCharacterGender(character)).toBe("");
  });

  it("rejects a gender value that conflicts with the configured labels", () => {
    expect(() =>
      getCharacterGenderOptions({
        id: "c3",
        gender: "girl",
        genderLabelStyle: "adult",
      }),
    ).toThrow(/does not match the label style/);
  });
});
