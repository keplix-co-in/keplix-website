/** Fuel is saved in small letters. On screen: "Petrol", "Diesel", but "EV", "CNG", "LPG". */
export const fuelText = (f?: string | null) => (!f ? "" : ["ev", "cng", "lpg"].includes(f.toLowerCase()) ? f.toUpperCase() : f[0]!.toUpperCase() + f.slice(1));
