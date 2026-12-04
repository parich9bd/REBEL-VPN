# Zero-cost infrastructure decision

Research was refreshed on 2026-12-04 using official provider documentation.

| Option | Cost and limits | Suitability | Decision |
| --- | --- | --- | --- |
| Oracle Cloud Always Free Ampere A1 | Oracle documents 2 OCPUs, 12 GB RAM and 200 GB block volume total in the home region. Account verification and host capacity can block creation. | Best candidate for a persistent personal WireGuard exit node with public IP and UDP rules configured by the owner. | Preferred, pending legitimate account verification and capacity. |
| Existing authorised remote Linux computer | No new provider cost; relies on the owner's existing network and public reachability. | Best for an immediate controlled proof when a suitable host already exists. | Preferred for first tunnel if available. |
| Tailscale Personal exit node | Personal plan is $0 for up to six users; exit nodes route tailnet traffic through an owner-controlled device. | Useful for a private tailnet and existing-device exit, but is not the REBEL WireGuard public-server architecture. | Valid fallback for personal use, not a replacement for this server engine. |
| GitHub Actions Linux runner | Public-repo standard runners are free; private repos consume included minutes, after which usage can be billed or blocked. | Suitable only for ephemeral Linux network-namespace verification; never as an exit node. | Workflow prepared, not executed or published. |

Oracle describes Always Free resources and capacity limitations: <https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm>. Tailscale documents exit-node routing and plan availability: <https://tailscale.com/docs/features/exit-nodes> and <https://tailscale.com/pricing>. GitHub documents Actions quotas and billing: <https://docs.github.com/en/billing/concepts/product-billing/github-actions>.

There is no guaranteed permanent, no-verification, no-cost public exit node. Oracle requires the least unavoidable owner intervention for a persistent server: legitimate account creation/verification and selecting an available Always Free shape. REBEL must not use promotional credits, unknown public servers, or CI runners as permanent VPN infrastructure.
