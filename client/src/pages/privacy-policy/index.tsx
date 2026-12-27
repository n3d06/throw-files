import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { ArrowLeft } from "lucide-react";
import { Footer } from "../../components";
import { usePageMeta } from "../../utils/page-meta";

const LAST_UPDATED = "November 28, 2026";

const SUMMARY: [string, string][] = [
  ["Files", "Never stored. They go straight to the other device, or pass through our relay in memory."],
  ["Logs", "None of files, filenames, channel codes or IP addresses."],
  ["Tracking", "No analytics, cookies, ads or third-party scripts."],
  ["Your part", "Anyone with the channel code can receive what you send. Share it like a password."],
];

/** Defined up here because SECTIONS renders it as the module loads. */
const TableScroll = styled.div`
  margin-top: 16px;
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    line-height: 20px;
  }

  th,
  td {
    padding: 8px 10px;
    border: 1px solid var(--md-outline-variant);
    text-align: left;
    vertical-align: top;
  }

  th {
    font-weight: 600;
  }

  thead {
    background: var(--md-surface-container-high);
  }
`;

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "how-it-works",
    title: "How files travel",
    body: (
      <>
        <p>
          A file moves from one device to another without ever being saved on the
          way. It takes one of two paths, chosen by the Auto / P2P / Relay
          switch. Auto uses the relay when a direct connection isn't possible,
          and the page shows which path is in use.
        </p>
        <TableScroll>
          <table>
            <thead>
              <tr>
                <td />
                <th scope="col">Direct (P2P)</th>
                <th scope="col">Relay</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Path</th>
                <td>Straight between devices over WebRTC</td>
                <td>In chunks through our Cloudflare Worker</td>
              </tr>
              <tr>
                <th scope="row">Encryption</th>
                <td>End to end (DTLS)</td>
                <td>
                  TLS to and from the Worker, <strong>not end to end</strong>
                </td>
              </tr>
              <tr>
                <th scope="row">Our servers</th>
                <td>Never see the file, only help the devices find each other</td>
                <td>Hold each chunk in memory just long enough to forward it</td>
              </tr>
              <tr>
                <th scope="row">Your IP address</th>
                <td>Visible to the other devices on the channel</td>
                <td>Not shared with them</td>
              </tr>
            </tbody>
          </table>
        </TableScroll>
      </>
    ),
  },
  {
    id: "sensitive-files",
    title: "Sensitive files",
    body: (
      <>
        <p>
          Because the relay decrypts data in order to forward it, our
          infrastructure is technically capable of observing the bytes passing
          through. We do not log or inspect them, but you should not take that on
          trust for material that genuinely requires secrecy.
        </p>
        <p>
          For anything sensitive, choose <strong>P2P</strong>, or encrypt the
          file yourself first. An encrypted archive, with its password shared
          over a different channel, is enough.
        </p>
      </>
    ),
  },
  {
    id: "storage",
    title: "What is stored",
    body: (
      <ul>
        <li>
          <strong>On our servers:</strong> nothing. Files are not written to
          disk, to a database or to object storage, so there is no copy to delete
          or hand over.
        </li>
        <li>
          <strong>In your browser:</strong> the list of files and messages lasts
          until you close or reload the tab. Your theme and your Auto / P2P /
          Relay choice are saved in <code>localStorage</code> and never leave
          your device.
        </li>
        <li>
          <strong>On your disk:</strong> received files are never saved
          automatically. You always choose.
        </li>
      </ul>
    ),
  },
  {
    id: "third-parties",
    title: "Third parties",
    body: (
      <ul>
        <li>
          <strong>Cloudflare</strong> hosts the site and the relay, so it
          processes your connection as our infrastructure provider.
        </li>
        <li>
          <strong>STUN servers</strong> run by Cloudflare and Google tell your
          browser its public IP address when it sets up a direct connection. They
          see that address, but no file data. Choose <strong>Relay</strong> if
          you don't want to share your IP address with other devices.
        </li>
        <li>
          Everything else the page loads, fonts included, comes from our own
          domain.
        </li>
      </ul>
    ),
  },
  {
    id: "channel-codes",
    title: "Channel codes",
    body: (
      <p>
        The channel code is the only thing protecting a transfer. Anyone who
        knows it and is connected at the same time can receive what you send.
        Share it over a channel you trust, and start a new one when you are done.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        ThrowFiles is open source, so you can check all of this in the code. If
        something here does not match what you find, that is a bug: please{" "}
        <a
          href="https://github.com/n3d06/throw-files/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          open an issue on GitHub
        </a>
        .
      </p>
    ),
  },
];

const PrivacyPolicy = () => {
  usePageMeta("Privacy policy · ThrowFiles", "/privacy-policy");

  return (
    <>
      <Page>
        <Outline aria-label="On this page">
          {SECTIONS.map(({ id, title }) => (
            <a key={id} href={`#${id}`}>
              {title}
            </a>
          ))}
        </Outline>

        <Article>
          <Back to="/">
            <ArrowLeft size={16} aria-hidden="true" /> Back to transfer
          </Back>
          <h1>Privacy policy</h1>
          <Updated>Last updated {LAST_UPDATED}</Updated>

          <Summary>
            {SUMMARY.map(([term, text]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </Summary>

          {SECTIONS.map(({ id, title, body }) => (
            <section key={id} id={id}>
              <h2>{title}</h2>
              {body}
            </section>
          ))}
        </Article>
      </Page>
      <Footer />
    </>
  );
};

/** The article, with an outline beside it when there is room. */
const Page = styled.div`
  display: flex;
  justify-content: center;
  gap: 48px;
  padding: 72px 16px 72px;
`;

const Outline = styled.nav`
  display: none;

  @media (min-width: 960px) {
    position: sticky;
    top: 72px;
    align-self: flex-start;
    display: flex;
    flex-direction: column;
    width: 176px;
    border-left: 1px solid var(--md-outline-variant);
  }

  a {
    padding: 4px 12px;
    color: var(--md-on-surface-variant);
    text-decoration: none;
  }

  a:hover {
    background: var(--row-hover);
    color: var(--md-on-surface);
  }
`;

/** Set like VS Code's Markdown preview. */
const Article = styled.main`
  flex: 1;
  min-width: 0;
  max-width: 680px;
  font-size: 14px;
  line-height: 22px;

  h1 {
    margin-top: 16px;
    font-size: 26px;
    line-height: 34px;
    font-weight: 600;
  }

  section {
    margin-top: 32px;
    scroll-margin-top: 64px;
  }

  h2 {
    margin-bottom: 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--md-outline-variant);
    font-size: 18px;
    line-height: 24px;
    font-weight: 600;
  }

  p + p,
  li + li {
    margin-top: 10px;
  }

  ul {
    padding-left: 20px;
  }

  strong {
    font-weight: 600;
  }

  code {
    padding: 1px 4px;
    border-radius: 3px;
    background: var(--md-surface-container-highest);
    font-family: var(--font-code);
    font-size: 13px;
  }
`;

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const Updated = styled.p`
  color: var(--md-on-surface-variant);
`;

/** The whole policy in four lines. */
const Summary = styled.dl`
  margin-top: 20px;
  background: var(--md-surface-container-high);
  border: 1px solid var(--md-outline-variant);

  > div {
    display: flex;
    gap: 12px;
    padding: 10px 14px;
  }

  > div + div {
    border-top: 1px solid var(--md-outline-variant);
  }

  dt {
    flex: 0 0 72px;
    font-weight: 600;
  }

  dd {
    flex: 1;
    min-width: 0;
  }
`;

export default PrivacyPolicy;
