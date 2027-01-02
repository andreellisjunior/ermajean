import React from "react";
import { act, render } from "@testing-library/react-native";
import { RecipeCooking } from "@/components/redesign/RecipeCooking";

jest.mock("@/components/redesign/ui", () => ({ S: {} }));
jest.mock("@/components/redesign/ErmaJean", () => ({ ErmaJean: () => null }));
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  useReducedMotion: () => true,
  useSharedValue: (value: number) => ({ value }),
  useAnimatedStyle: (style: () => object) => style(),
}));

afterEach(() => {
  jest.useRealTimers();
});
test("explains long recipe waits without inventing progress", () => {
  jest.useFakeTimers();
  const ui = render(<RecipeCooking weekly={false} alternate={false} />);
  expect(ui.getByText("Cooking up your recipe…")).toBeTruthy();
  act(() => {
    jest.advanceTimersByTime(12000);
  });
  expect(ui.getByText(/Still cooking/)).toBeTruthy();
  ui.unmount();
});
test("distinguishes the first weekly set from new options", () => {
  const ui = render(<RecipeCooking weekly alternate={false} />);
  expect(ui.getByText("Cooking up your week…")).toBeTruthy();
  ui.rerender(<RecipeCooking weekly alternate />);
  expect(ui.getByText("Cooking up seven more ideas…")).toBeTruthy();
});
