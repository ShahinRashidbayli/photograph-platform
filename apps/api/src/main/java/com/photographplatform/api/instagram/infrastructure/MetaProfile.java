package com.photographplatform.api.instagram.infrastructure;

/**
 * The Instagram user behind a DM, as Meta describes them.
 *
 * @param username always present
 * @param name     the display name they set, or null
 */
public record MetaProfile(String username, String name) {
}
