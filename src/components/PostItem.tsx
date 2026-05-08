import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react-native";

import { BORDER_RADIUS, COLORS, SPACING, TYPOGRAPHY } from "../theme";
import PostAudioPlayer from "./PostAudioPlayer";

const PostItem = ({
  post,
  itemHeight,
  navigation,
  onLike,
  onBookmark,
  onShare,
  shouldPlayAudio,
}) => (
  <View
    style={[
      styles.slide,
      {
        height: itemHeight,
        backgroundColor: post.background_color || COLORS.background,
      },
    ]}
  >
    <View style={styles.topOverlay}>
      <View style={styles.forYouPill}>
        <Text style={styles.forYouText}>
          {post.recommendation_bucket_label || "Pour toi"}
        </Text>
      </View>

      {post.genre_label ? (
        <View style={styles.genreBadge}>
          <Text style={styles.genreBadgeText}>
            {post.genre_label.toUpperCase()}
          </Text>
        </View>
      ) : null}
    </View>

    <View style={styles.centerContent}>
      <Text style={styles.postContent}>{post.content}</Text>
      {Array.isArray(post.tags) && post.tags.length > 0 ? (
        <View style={styles.tagsRow}>
          {post.tags.slice(0, 4).map((tag) => (
            <Text key={tag} style={styles.tagText}>
              #{tag}
            </Text>
          ))}
        </View>
      ) : null}
      <PostAudioPlayer
        audioUrl={post.audio_url}
        audioTitle={post.audio_title}
        audioDurationMs={post.audio_duration_ms}
        shouldPlay={shouldPlayAudio}
      />
    </View>

    <View style={styles.rightActions}>
      <TouchableOpacity style={styles.actionButton} onPress={() => onLike(post.id)}>
        <Heart
          color={post.user_has_liked ? COLORS.error : COLORS.text}
          fill={post.user_has_liked ? COLORS.error : "transparent"}
          size={30}
        />
        <Text style={styles.actionText}>{post.likes_count || 0}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => navigation.navigate("Comments", { postId: post.id })}
      >
        <MessageCircle color={COLORS.text} size={30} />
        <Text style={styles.actionText}>{post.comments_count || 0}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionButton} onPress={() => onBookmark(post.id)}>
        <Bookmark
          color={post.user_has_bookmarked ? COLORS.accent : COLORS.text}
          fill={post.user_has_bookmarked ? COLORS.accent : "transparent"}
          size={30}
        />
        <Text style={styles.actionText}>{post.bookmarks_count || 0}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionButton} onPress={() => onShare(post)}>
        <Share2 color={COLORS.text} size={30} />
      </TouchableOpacity>
    </View>

    <View style={styles.bottomInfo}>
      <TouchableOpacity
        style={styles.authorRow}
        activeOpacity={0.85}
        onPress={() =>
          navigation.navigate("UserProfile", { username: post.author_username })
        }
      >
        <Image
          source={{
            uri:
              post.author_avatar ||
              `https://ui-avatars.com/api/?name=${post.author_name}&background=random`,
          }}
          style={styles.authorAvatar}
        />
        <View style={styles.authorMeta}>
          <Text style={styles.authorName}>
            @{post.author_username || post.author_name}
          </Text>
          <Text style={styles.postMeta}>
            {post.created_at_formatted || "Maintenant"}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  slide: {
    justifyContent: "center",
    paddingHorizontal: SPACING.xl,
  },
  topOverlay: {
    position: "absolute",
    top: SPACING.xl,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  forYouPill: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  forYouText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  genreBadge: {
    backgroundColor: COLORS.tagBackground,
    borderWidth: 1,
    borderColor: COLORS.tagBorder,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  genreBadgeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  centerContent: {
    alignItems: "center",
  },
  postContent: {
    ...TYPOGRAPHY.immersive,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: SPACING.lg,
  },
  tagText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginHorizontal: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  rightActions: {
    position: "absolute",
    right: SPACING.md,
    bottom: 140,
    alignItems: "center",
  },
  actionButton: {
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  actionText: {
    color: COLORS.text,
    fontSize: 12,
    marginTop: SPACING.xs,
    fontWeight: "600",
  },
  bottomInfo: {
    position: "absolute",
    left: SPACING.lg,
    right: 90,
    bottom: 110,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  authorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  authorMeta: {
    flex: 1,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },
  postMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
});

export default PostItem;
