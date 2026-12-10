import type { InjectionKey, Ref } from 'vue'

/** Whether request editors recognize Scalar variables and offer variable autocomplete. */
export const REQUEST_VARIABLE_INTERPOLATION: InjectionKey<Readonly<Ref<boolean>>> =
  Symbol('requestVariableInterpolation')
