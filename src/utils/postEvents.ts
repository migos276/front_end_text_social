import { DeviceEventEmitter } from "react-native";

const COMMENT_ADDED_EVENT = "commentAdded";
const POST_CREATED_EVENT = "postCreated";
const POST_DELETED_EVENT = "postDeleted";

export const emitCommentAdded = (postId, commentsCount) => {
  DeviceEventEmitter.emit(COMMENT_ADDED_EVENT, {
    postId,
    commentsCount,
  });
};

export const subscribeToCommentAdded = (listener) =>
  DeviceEventEmitter.addListener(COMMENT_ADDED_EVENT, listener);

export const emitPostCreated = (post) => {
  DeviceEventEmitter.emit(POST_CREATED_EVENT, post);
};

export const subscribeToPostCreated = (listener) =>
  DeviceEventEmitter.addListener(POST_CREATED_EVENT, listener);

export const emitPostDeleted = (postId) => {
  DeviceEventEmitter.emit(POST_DELETED_EVENT, { postId });
};

export const subscribeToPostDeleted = (listener) =>
  DeviceEventEmitter.addListener(POST_DELETED_EVENT, listener);
