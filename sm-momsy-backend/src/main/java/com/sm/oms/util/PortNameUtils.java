// src/main/java/com/sm/oms/util/PortNameUtils.java
package com.sm.oms.util;

import java.util.Arrays;
import java.util.stream.Collectors;

import lombok.experimental.UtilityClass;

/**
 * Utility class for port name normalization and comparison
 * Ensures consistent handling of port names across the application
 */
@UtilityClass
public class PortNameUtils {

    /**
     * Capitalize port name properly for storage
     * Examples:
     * - "shanghai port" → "Shanghai Port"
     * - "NEW YORK" → "New York"
     * - "port of genoa" → "Port Of Genoa"
     * 
     * @param portName Original port name
     * @return Properly capitalized port name
     */
    public static String capitalize(String portName) {
        if (portName == null || portName.trim().isEmpty()) {
            return portName;
        }

        // Split by spaces and capitalize each word
        return Arrays.stream(portName.trim().split("\\s+"))
            .map(word -> {
                if (word.isEmpty()) return word;
                
                // Special handling for common abbreviations
                String upper = word.toUpperCase();
                if (isAbbreviation(upper)) {
                    return upper;
                }
                
                // Capitalize first letter, rest lowercase
                return word.substring(0, 1).toUpperCase() + 
                       word.substring(1).toLowerCase();
            })
            .collect(Collectors.joining(" "));
    }

    /**
     * Normalize port name for comparison (lowercase, no special chars)
     * Examples:
     * - "Shanghai Port" → "shanghai port"
     * - "Port of Genoa" → "port of genoa"
     * 
     * @param portName Original port name
     * @return Normalized port name for comparison
     */
    public static String normalize(String portName) {
        if (portName == null || portName.trim().isEmpty()) {
            return "";
        }
        return portName.trim().toLowerCase();
    }

    /**
     * Normalize for fuzzy matching (lowercase, no spaces/special chars)
     * Examples:
     * - "Shanghai Port" → "shanghaiport"
     * - "Port of Genoa" → "portofgenoa"
     * 
     * @param portName Original port name
     * @return Fuzzy-normalized port name
     */
    public static String normalizeForFuzzy(String portName) {
        if (portName == null || portName.trim().isEmpty()) {
            return "";
        }
        return portName.trim()
            .toLowerCase()
            .replaceAll("[^a-z0-9]", "");
    }

    /**
     * Compare two port names (case-insensitive)
     * 
     * @param name1 First port name
     * @param name2 Second port name
     * @return true if names match (ignoring case)
     */
    public static boolean equals(String name1, String name2) {
        return normalize(name1).equals(normalize(name2));
    }

    /**
     * Check if name1 contains name2 (case-insensitive)
     * 
     * @param name1 Port name to search in
     * @param name2 Port name to search for
     * @return true if name1 contains name2
     */
    public static boolean contains(String name1, String name2) {
        return normalize(name1).contains(normalize(name2));
    }

    /**
     * Check if names match fuzzy (ignoring spaces and special chars)
     * 
     * @param name1 First port name
     * @param name2 Second port name
     * @return true if names match fuzzy
     */
    public static boolean fuzzyMatch(String name1, String name2) {
        String fuzzy1 = normalizeForFuzzy(name1);
        String fuzzy2 = normalizeForFuzzy(name2);
        
        // Match if one contains the other
        return fuzzy1.contains(fuzzy2) || fuzzy2.contains(fuzzy1);
    }

    /**
     * Calculate similarity score between two port names (0.0 to 1.0)
     * Uses Levenshtein distance
     * 
     * @param name1 First port name
     * @param name2 Second port name
     * @return Similarity score (1.0 = identical, 0.0 = completely different)
     */
    public static double similarity(String name1, String name2) {
        String n1 = normalizeForFuzzy(name1);
        String n2 = normalizeForFuzzy(name2);
        
        if (n1.isEmpty() && n2.isEmpty()) return 1.0;
        if (n1.isEmpty() || n2.isEmpty()) return 0.0;
        
        int maxLength = Math.max(n1.length(), n2.length());
        int distance = levenshteinDistance(n1, n2);
        
        return 1.0 - ((double) distance / maxLength);
    }

    /**
     * Check if word is a common abbreviation that should stay uppercase
     */
    private static boolean isAbbreviation(String word) {
        return word.length() <= 3 && 
               (word.equals("USA") || word.equals("UAE") || 
                word.equals("UK") || word.equals("EU"));
    }

    /**
     * Calculate Levenshtein distance between two strings
     */
    private static int levenshteinDistance(String s1, String s2) {
        int[][] dp = new int[s1.length() + 1][s2.length() + 1];

        for (int i = 0; i <= s1.length(); i++) {
            dp[i][0] = i;
        }
        for (int j = 0; j <= s2.length(); j++) {
            dp[0][j] = j;
        }

        for (int i = 1; i <= s1.length(); i++) {
            for (int j = 1; j <= s2.length(); j++) {
                int cost = (s1.charAt(i - 1) == s2.charAt(j - 1)) ? 0 : 1;
                dp[i][j] = Math.min(
                    Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
                    dp[i - 1][j - 1] + cost
                );
            }
        }

        return dp[s1.length()][s2.length()];
    }

    /**
     * Validate port name format
     * 
     * @param portName Port name to validate
     * @return true if valid
     */
    public static boolean isValid(String portName) {
        if (portName == null || portName.trim().isEmpty()) {
            return false;
        }
        
        String trimmed = portName.trim();
        
        // Must be at least 2 characters
        if (trimmed.length() < 2) {
            return false;
        }
        
        // Must contain at least one letter
        if (!trimmed.matches(".*[a-zA-Z].*")) {
            return false;
        }
        
        return true;
    }
}