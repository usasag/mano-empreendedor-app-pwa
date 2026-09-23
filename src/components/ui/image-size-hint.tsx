"use client"

import { Text, type TextProps } from "@chakra-ui/react"
import { IMAGE_SPECS, type ImageKind } from "@/lib/images/specs"
import { useLanguage } from "@/lib/i18n/LanguageProvider"

/** The recommended size for an image kind, as shown on every upload form. */
export function ImageSizeHint({ kind, ...rest }: { kind: ImageKind } & TextProps) {
  const { t } = useLanguage()
  const spec = IMAGE_SPECS[kind]
  return (
    <Text fontSize="xs" color="fg.muted" {...rest}>
      {t("images.sizeHint", {
        ratio: spec.ratioLabel,
        idealW: spec.ideal.width,
        idealH: spec.ideal.height,
        minW: spec.min.width,
        minH: spec.min.height,
      })}{" "}
      {t("images.wholeImageNote")}
    </Text>
  )
}
