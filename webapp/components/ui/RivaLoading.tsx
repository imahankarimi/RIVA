"use client";

import * as React from "react";
import { createRivaLoadingLifecycle } from "../../../design-system/RivaLoading";

export const { RivaLoadingProvider, RivaLoadingPending } =
  createRivaLoadingLifecycle(React);
