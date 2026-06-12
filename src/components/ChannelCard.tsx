import { Link } from "@tanstack/react-router";
import { Tv } from "lucide-react";
import { useState } from "react";
import type { Channel } from "@/lib/queries";

export function ChannelCard({ channel }: { channel: Channel }) {
  const [imgFailed, setImgFailed] = useState(false);
  // Upgrade plain http→https so the browser doesn't block mixed-content thumbnails
  const safeLogo = channel.logo_url?.startsWith("http://")
    ? channel.logo_url.replace("http://", "https://")
    : channel.logo_url;
  const showImg = safeLogo && !imgFailed;
  return (
    <Link
      to="/watch/$channelId"
      params={{ channelId: channel.id }}
      className="group block rounded-xl overflow-hidden transition-transform hover:scale-[1.03] hover:-translate-y-0.5"
      style={{ background: "var(--gradient-card)", boxShadow: "var(--shadow-card)" }}
    >
      <div
        className={`aspect-video relative overflow-hidden grid place-items-center ${
          showImg ? "bg-white" : "bg-surface-elevated"
        }`}
      >
        {showImg ? (
          <img
            src={safeLogo!}
            alt={channel.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="max-w-[70%] max-h-[70%] object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-2 text-center">
            <Tv className="size-8 text-muted-foreground" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground line-clamp-2">
              {channel.name}
            </span>
          </div>
        )}
        {channel.is_live && (
          <span className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-background/70 backdrop-blur text-[10px] font-semibold uppercase tracking-wider">
            <span className="live-dot" />
            Live
          </span>
        )}
        {channel.country && (
          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-background/70 backdrop-blur text-[10px] font-medium">
            {channel.country}
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-sm truncate">{channel.name}</h3>
        {channel.description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">{channel.description}</p>
        )}
      </div>
    </Link>
  );
}
