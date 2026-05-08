import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput, 
  TouchableOpacity, 
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Heart } from 'lucide-react-native';
import { COLORS, TYPOGRAPHY, SPACING, BORDER_RADIUS } from '../theme';
import { commentService } from '../services';
import { emitCommentAdded } from '../utils/postEvents';

const CommentItem = ({ comment }) => (
  <View style={styles.commentContainer}>
    <Image 
      source={{ uri: comment.author_avatar || `https://ui-avatars.com/api/?name=${comment.author_name}&background=random` }} 
      style={styles.avatar} 
    />
    <View style={styles.commentContent}>
      <View style={styles.commentHeader}>
        <Text style={styles.authorName}>{comment.author_name}</Text>
        <Text style={styles.time}>{comment.created_at_formatted || '45m'}</Text>
      </View>
      <Text style={styles.text}>{comment.text}</Text>
      <View style={styles.commentFooter}>
        <TouchableOpacity style={styles.footerAction}>
          <Heart color={COLORS.textSecondary} size={14} />
          <Text style={styles.footerActionText}>{comment.likes_count || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerAction}>
          <Text style={styles.footerActionText}>Reply</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);

const CommentsScreen = ({ route, navigation }) => {
  const { postId } = route.params;
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchComments = async () => {
    try {
      const data = await commentService.getComments(postId);
      setComments(data || []);
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Erreur de chargement des commentaires');
      console.error('Erreur fetchComments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, []);

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await commentService.addComment(postId, newComment);
      setComments((currentComments) => {
        const nextComments = [data, ...currentComments];
        emitCommentAdded(postId, nextComments.length);
        return nextComments;
      });
      setNewComment('');
    } catch (error) {
      setError(error instanceof Error ? error.message : "Erreur lors de l'envoi du commentaire");
      console.error('Erreur handlePostComment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 24 : 0}
    >
      <View style={styles.modalContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Responses <Text style={styles.count}>{comments.length}</Text></Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <X color={COLORS.text} size={24} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator style={{ flex: 1 }} color={COLORS.text} />
        ) : (
          <>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => <CommentItem comment={item} />}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>Soyez le premier à répondre.</Text>
                </View>
              }
            />
          </>
        )}

        <View style={[styles.inputArea, { paddingBottom: Math.max(insets.bottom, SPACING.md) }]}>
          <Image 
            source={{ uri: 'https://ui-avatars.com/api/?name=User&background=random' }} 
            style={styles.inputAvatar} 
          />
          <TextInput
            style={styles.input}
            placeholder="Add a response..."
            placeholderTextColor={COLORS.textSecondary}
            value={newComment}
            onChangeText={setNewComment}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity 
            onPress={handlePostComment}
            disabled={submitting || !newComment.trim()}
          >
            <Text style={[
              styles.postButton,
              (!newComment.trim() || submitting) && { opacity: 0.5 }
            ]}>
              Post
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '80%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  count: {
    color: COLORS.textSecondary,
    fontWeight: '400',
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: SPACING.sm,
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  time: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  text: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 20,
  },
  commentFooter: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  footerActionText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginLeft: 4,
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    maxHeight: 100,
  },
  postButton: {
    color: COLORS.text,
    fontWeight: '700',
    paddingHorizontal: SPACING.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    textAlign: 'center',
  },
});

export default CommentsScreen;
