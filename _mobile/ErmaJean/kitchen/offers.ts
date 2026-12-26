export type Placement =
  | "upgrade_settings"
  | "recipe_limit_reached"
  | "image_limit_reached"
  | "weekly_meal_plan"
  | "advanced_nutrition"
  | "onboarding_complete";
type Handler = {
  owner: string;
  present: (p: Placement) => Promise<void>;
  restore: () => Promise<void>;
};
let active: Handler | undefined;
export function attach(handler: Handler) {
  active = handler;
  return () => {
    if (active === handler) active = undefined;
  };
}
export function billingFor(owner: string) {
  return active?.owner === owner ? active : undefined;
}
