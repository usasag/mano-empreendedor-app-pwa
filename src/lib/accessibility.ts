/**
 * Estilos de foco visíveis para elementos interativos customizados.
 * Contraste mínimo de 3:1 contra fundos claros e escuros.
 */
export const focusRingStyle = {
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "blue.500",
    outlineOffset: "2px",
  },
};

/**
 * Variante para elementos sobre fundos escuros (ex: back links sobre imagens).
 */
export const focusRingStyleOnDark = {
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "white",
    outlineOffset: "2px",
    boxShadow: "0 0 0 4px rgba(59, 130, 246, 0.5)",
  },
};
