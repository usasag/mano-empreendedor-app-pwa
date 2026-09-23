"use client"

import { Box, type BoxProps } from "@chakra-ui/react"
import * as React from "react"
import { IMAGE_SPECS, type ImageKind } from "@/lib/images/specs"

export interface FitImageProps extends Omit<BoxProps, "children"> {
  src: string
  alt: string
  /** Frame proportion; taken from the image kind's spec when omitted. */
  kind?: ImageKind
  ratio?: number
  loading?: "lazy" | "eager"
  /** Overlays (badges, buttons) drawn above the image. */
  children?: React.ReactNode
}

/**
 * Shows an uploaded image whole inside a frame of fixed proportion.
 *
 * `object-fit: cover` crops anything that is not already in the frame's shape,
 * which cut off product photos, logos and banners across the app. Here the
 * image is contained instead, and the empty bands are filled with a blurred,
 * enlarged copy of the same image so the frame never looks broken. An image
 * sent at its ideal proportion fills the frame exactly.
 */
export const FitImage = React.forwardRef<HTMLDivElement, FitImageProps>(
  function FitImage({ src, alt, kind, ratio, loading = "lazy", children, ...rest }, ref) {
    const aspectRatio = ratio ?? (kind ? IMAGE_SPECS[kind].ratio : undefined)
    return (
      <Box
        ref={ref}
        position="relative"
        overflow="hidden"
        bg="bg.panel"
        aspectRatio={aspectRatio}
        {...rest}
      >
        <Box
          asChild
          position="absolute"
          inset="0"
          w="100%"
          h="100%"
          objectFit="cover"
          filter="blur(18px)"
          transform="scale(1.2)"
          opacity={0.7}
          aria-hidden="true"
          pointerEvents="none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading={loading} />
        </Box>
        <Box
          asChild
          position="absolute"
          inset="0"
          w="100%"
          h="100%"
          objectFit="contain"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading={loading} />
        </Box>
        {children}
      </Box>
    )
  },
)
