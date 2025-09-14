import * as React from "react"

// Enhanced breakpoints for better responsive design
const BREAKPOINTS = {
  xs: 475,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const

type Breakpoint = keyof typeof BREAKPOINTS

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${BREAKPOINTS.md - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < BREAKPOINTS.md)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < BREAKPOINTS.md)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}

// Enhanced hook for responsive breakpoints
export function useResponsive() {
  const [breakpoint, setBreakpoint] = React.useState<Breakpoint>('lg')
  const [dimensions, setDimensions] = React.useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  })

  React.useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth
      let newBreakpoint: Breakpoint = 'lg'

      if (width < BREAKPOINTS.xs) newBreakpoint = 'xs'
      else if (width < BREAKPOINTS.sm) newBreakpoint = 'sm'
      else if (width < BREAKPOINTS.md) newBreakpoint = 'md'
      else if (width < BREAKPOINTS.lg) newBreakpoint = 'lg'
      else if (width < BREAKPOINTS.xl) newBreakpoint = 'xl'
      else newBreakpoint = '2xl'

      setBreakpoint(newBreakpoint)
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    updateBreakpoint()
    window.addEventListener('resize', updateBreakpoint)
    return () => window.removeEventListener('resize', updateBreakpoint)
  }, [])

  return {
    breakpoint,
    dimensions,
    isMobile: breakpoint === 'xs' || breakpoint === 'sm' || breakpoint === 'md',
    isTablet: breakpoint === 'md' || breakpoint === 'lg',
    isDesktop: breakpoint === 'lg' || breakpoint === 'xl' || breakpoint === '2xl',
    isSmallScreen: breakpoint === 'xs' || breakpoint === 'sm',
    isMediumScreen: breakpoint === 'md' || breakpoint === 'lg',
    isLargeScreen: breakpoint === 'xl' || breakpoint === '2xl',
    // Specific breakpoint checks
    isXs: breakpoint === 'xs',
    isSm: breakpoint === 'sm',
    isMd: breakpoint === 'md',
    isLg: breakpoint === 'lg',
    isXl: breakpoint === 'xl',
    is2xl: breakpoint === '2xl',
  }
}

// Hook for orientation detection
export function useOrientation() {
  const [orientation, setOrientation] = React.useState<'portrait' | 'landscape'>('portrait')

  React.useEffect(() => {
    const updateOrientation = () => {
      setOrientation(window.innerHeight > window.innerWidth ? 'portrait' : 'landscape')
    }

    updateOrientation()
    window.addEventListener('resize', updateOrientation)
    window.addEventListener('orientationchange', updateOrientation)
    
    return () => {
      window.removeEventListener('resize', updateOrientation)
      window.removeEventListener('orientationchange', updateOrientation)
    }
  }, [])

  return {
    orientation,
    isPortrait: orientation === 'portrait',
    isLandscape: orientation === 'landscape',
  }
}

// Hook for touch device detection
export function useTouchDevice() {
  const [isTouchDevice, setIsTouchDevice] = React.useState(false)

  React.useEffect(() => {
    const checkTouchDevice = () => {
      const touchSupported = 'ontouchstart' in window || navigator.maxTouchPoints > 0
      setIsTouchDevice(touchSupported)
    }

    checkTouchDevice()
  }, [])

  return isTouchDevice
}

// Hook for viewport size changes
export function useViewportSize() {
  const [viewportSize, setViewportSize] = React.useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  })

  React.useEffect(() => {
    const updateViewportSize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    updateViewportSize()
    window.addEventListener('resize', updateViewportSize)
    return () => window.removeEventListener('resize', updateViewportSize)
  }, [])

  return viewportSize
}

// Hook for scroll position
export function useScrollPosition() {
  const [scrollPosition, setScrollPosition] = React.useState({
    x: 0,
    y: 0,
  })

  React.useEffect(() => {
    const updateScrollPosition = () => {
      setScrollPosition({
        x: window.pageXOffset,
        y: window.pageYOffset,
      })
    }

    updateScrollPosition()
    window.addEventListener('scroll', updateScrollPosition)
    return () => window.removeEventListener('scroll', updateScrollPosition)
  }, [])

  return scrollPosition
}

// Hook for device pixel ratio
export function useDevicePixelRatio() {
  const [pixelRatio, setPixelRatio] = React.useState(
    typeof window !== 'undefined' ? window.devicePixelRatio : 1
  )

  React.useEffect(() => {
    const updatePixelRatio = () => {
      setPixelRatio(window.devicePixelRatio)
    }

    updatePixelRatio()
    window.addEventListener('resize', updatePixelRatio)
    return () => window.removeEventListener('resize', updatePixelRatio)
  }, [])

  return pixelRatio
}

// Hook for safe area insets (for mobile devices with notches)
export function useSafeAreaInsets() {
  const [safeAreaInsets, setSafeAreaInsets] = React.useState({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  })

  React.useEffect(() => {
    const updateSafeAreaInsets = () => {
      const style = getComputedStyle(document.documentElement)
      setSafeAreaInsets({
        top: parseInt(style.getPropertyValue('--sat') || '0'),
        right: parseInt(style.getPropertyValue('--sar') || '0'),
        bottom: parseInt(style.getPropertyValue('--sab') || '0'),
        left: parseInt(style.getPropertyValue('--sal') || '0'),
      })
    }

    updateSafeAreaInsets()
    window.addEventListener('resize', updateSafeAreaInsets)
    return () => window.removeEventListener('resize', updateSafeAreaInsets)
  }, [])

  return safeAreaInsets
}

// Hook for reduced motion preference
export function useReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false)

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return prefersReducedMotion
}

// Hook for color scheme preference
export function useColorScheme() {
  const [colorScheme, setColorScheme] = React.useState<'light' | 'dark'>('light')

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    setColorScheme(mediaQuery.matches ? 'dark' : 'light')

    const handleChange = (event: MediaQueryListEvent) => {
      setColorScheme(event.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return colorScheme
}

// Utility function to get responsive class names
export function getResponsiveClasses(
  baseClasses: string,
  mobileClasses?: string,
  tabletClasses?: string,
  desktopClasses?: string
) {
  return `${baseClasses} ${mobileClasses || ''} md:${tabletClasses || ''} lg:${desktopClasses || ''}`.trim()
}

// Utility function to get conditional classes based on breakpoint
export function getConditionalClasses(
  breakpoint: Breakpoint,
  classes: Record<Breakpoint, string>
) {
  return classes[breakpoint] || classes.lg || ''
}

// Export breakpoints for use in components
export { BREAKPOINTS }
