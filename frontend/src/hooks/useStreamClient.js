import { useState, useEffect } from "react";
import { StreamVideoClient } from "@stream-io/video-react-sdk";
import { StreamChat } from "stream-chat";
import toast from "react-hot-toast";
import { sessionApi } from "../api/sessions";

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY;

// The chat client is a shared singleton, so connects and disconnects run one at a time.
// Otherwise a late cleanup could disconnect the connection that replaced it.
let pendingWork = Promise.resolve();

const runSafely = async (step) => {
  try {
    await step();
  } catch (error) {
    console.error("Cleanup error:", error);
  }
};

/**
 * @param {{callId?: string, status?: string, role: "host"|"participant"|"observer"|null}} options
 */
function useStreamClient({ callId, status, role }) {
  const [streamClient, setStreamClient] = useState(null);
  const [call, setCall] = useState(null);
  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [isInitializingCall, setIsInitializingCall] = useState(true);

  // Depends on plain values, not the session object: that object changes whenever someone
  // joins or leaves, which would drop and restart a running call.
  useEffect(() => {
    if (!callId || !role || status !== "active") return;

    let cancelled = false;
    let videoClient = null;
    let videoCall = null;
    let chatClientInstance = null;

    const initCall = async () => {
      if (cancelled) return;

      try {
        const { userId, userName, userImage } = await sessionApi.getStreamToken();
        if (cancelled) return;
        // tokens expire after an hour; the clients call this whenever they need a new one
        const tokenProvider = async () => (await sessionApi.getStreamToken()).token;
        const streamUser = { id: userId, name: userName, image: userImage };

        videoClient = new StreamVideoClient({ apiKey, user: streamUser, tokenProvider });
        videoCall = videoClient.call("default", callId);

        if (role === "observer") {
          // set before joining, so the call's defaults do not turn them on
          await videoCall.camera.disable();
          await videoCall.microphone.disable();
        }

        await videoCall.join({ create: role !== "observer" });
        if (cancelled) return;
        setStreamClient(videoClient);
        setCall(videoCall);

        chatClientInstance = StreamChat.getInstance(apiKey);
        await chatClientInstance.connectUser(streamUser, tokenProvider);
        if (cancelled) return;
        setChatClient(chatClientInstance);

        const chatChannel = chatClientInstance.channel("messaging", callId);
        // code changes are chat messages; load enough history to find the latest one
        await chatChannel.watch({ messages: { limit: 100 } });
        if (cancelled) return;
        setChannel(chatChannel);
      } catch (error) {
        if (cancelled) return;
        toast.error("Failed to join video call");
        console.error("Error init call", error);
      } finally {
        if (!cancelled) setIsInitializingCall(false);
      }
    };

    const disconnect = async () => {
      // each step runs even if an earlier one fails, e.g. when the call was already left
      if (videoCall) await runSafely(() => videoCall.leave());
      if (chatClientInstance) await runSafely(() => chatClientInstance.disconnectUser());
      if (videoClient) await runSafely(() => videoClient.disconnectUser());
    };

    pendingWork = pendingWork.then(initCall);

    return () => {
      cancelled = true;
      setStreamClient(null);
      setCall(null);
      setChatClient(null);
      setChannel(null);
      setIsInitializingCall(true);
      pendingWork = pendingWork.then(disconnect);
    };
  }, [callId, status, role]);

  return {
    streamClient,
    call,
    chatClient,
    channel,
    isInitializingCall,
  };
}

export default useStreamClient;
