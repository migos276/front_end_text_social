import React from "react";
import { StyleSheet, View, Text, TouchableOpacity, Image } from "react-native";
import { Bookmark, Heart, MessageCircle, Music2, Share2 } from "lucide-react-native";
import { COLORS, SPACING, BORDER_RADIUS } from "../theme";

const PostCard = ({
  post,
  onPress,
  onAuthorPress,
  onLikePress,
  onCommentPress,
  onBookmarkPress,
  onSharePress,
}) => {
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: post.background_color || COLORS.surfaceLight },
      ]}
    >
      <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.authorInfo}
            onPress={onAuthorPress}
            activeOpacity={0.8}
          >
            <Image
              source={{
                uri:
                  post.author_avatar ||
                  `https://ui-avatars.com/api/?name=${post.author_name}&background=random`,
              }}
              style={styles.avatar}
            />
            <View>
              <Text style={styles.authorName}>{post.author_name}</Text>
              <Text style={styles.date}>
                {post.created_at_formatted || "Il y a 2 min"}
              </Text>
            </View>
          </TouchableOpacity>
          {post.genre_label && (
            <View style={styles.genreTag}>
              <Text style={styles.genreText}>
                {post.genre_label.toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.content} numberOfLines={5}>
          {post.content}
        </Text>

        {post.audio_url ? (
          <View style={styles.audioBadge}>
            <Music2 color={COLORS.text} size={12} />
            <Text style={styles.audioBadgeText}>
              {post.audio_title || "Audio"}
            </Text>
          </View>
        ) : null}

        {Array.isArray(post.tags) && post.tags.length > 0 ? (
          <View style={styles.tagsRow}>
            {post.tags.slice(0, 3).map((tag) => (
              <View key={tag} style={styles.miniTag}>
                <Text style={styles.miniTagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </TouchableOpacity>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.stat} onPress={onLikePress}>
          <Heart
            color={post.user_has_liked ? COLORS.error : COLORS.textSecondary}
            fill={post.user_has_liked ? COLORS.error : "transparent"}
            size={20}
          />
          <Text style={styles.statText}>{post.likes_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.stat} onPress={onCommentPress}>
          <MessageCircle color={COLORS.textSecondary} size={20} />
          <Text style={styles.statText}>{post.comments_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.stat} onPress={onBookmarkPress}>
          <Bookmark
            color={
              post.user_has_bookmarked ? COLORS.accent : COLORS.textSecondary
            }
            fill={post.user_has_bookmarked ? COLORS.accent : "transparent"}
            size={20}
          />
          <Text style={styles.statText}>{post.bookmarks_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.stat} onPress={onSharePress}>
          <Share2 color={COLORS.textSecondary} size={20} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surfaceLight,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
  },
  authorInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "600",
  },
  date: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  genreTag: {
    backgroundColor: COLORS.tagBackground,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.tagBorder,
    marginLeft: SPACING.sm,
  },
  genreText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "700",
  },
  content: {
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: SPACING.lg,
  },
  audioBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    marginBottom: SPACING.md,
  },
  audioBadgeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "700",
    marginLeft: SPACING.xs,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: SPACING.md,
  },
  miniTag: {
    backgroundColor: "rgba(0,0,0,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  miniTagText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: SPACING.lg,
  },
  statText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginLeft: SPACING.xs,
  },
});

export default PostCard;
