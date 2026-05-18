"use client"

import { NativeSelect as Select } from "@chakra-ui/react"
import * as React from "react"
import { useColorMode } from "./color-mode"

interface NativeSelectRootProps extends Select.RootProps {
  icon?: React.ReactNode
}

export const NativeSelectRoot = React.forwardRef<
  HTMLDivElement,
  NativeSelectRootProps
>(function NativeSelect(props, ref) {
  const { icon, children, ...rest } = props
  return (
    <Select.Root ref={ref} {...rest}>
      {children}
      <Select.Indicator>{icon}</Select.Indicator>
    </Select.Root>
  )
})

interface NativeSelectItem {
  value: string
  label: string
  disabled?: boolean
}

interface NativeSelectFieldProps extends Select.FieldProps {
  items?: Array<string | NativeSelectItem>
}

export const NativeSelectField = React.forwardRef<
  HTMLSelectElement,
  NativeSelectFieldProps
>(function NativeSelectField(props, ref) {
  const { items: itemsProp, children, ...rest } = props
  const { colorMode } = useColorMode()
  const stableColorMode = colorMode || "light"

  const items = React.useMemo(
    () =>
      itemsProp?.map((item) =>
        typeof item === "string" ? { label: item, value: item } : item,
      ),
    [itemsProp],
  )

  return (
    <Select.Field
      ref={ref}
      suppressHydrationWarning
      colorScheme={stableColorMode}
      minH={{ base: "44px", md: "40px" }}
      px="3"
      borderWidth="1px"
      borderColor="border.default"
      borderRadius="md"
      bg="bg.surface"
      color="fg.default"
      _focusVisible={{
        borderColor: "brand.primary",
        boxShadow: "0 0 0 2px var(--chakra-colors-color-palette-focus-ring)",
      }}
      _disabled={{
        opacity: 0.7,
        cursor: "not-allowed",
        bg: "bg.muted",
        color: "fg.muted",
      }}
      {...rest}
    >
      {children}
      {items?.map((item) => (
        <option key={item.value} value={item.value} disabled={item.disabled}>
          {item.label}
        </option>
      ))}
    </Select.Field>
  )
})
