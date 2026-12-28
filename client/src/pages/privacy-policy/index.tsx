import type { ReactNode } from "react";
import styled from "styled-components";
import { Box, Footer } from "../../components";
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
    border: 1px solid var(--line);
    text-align: left;
    vertical-align: top;
  }

  th {
    font-weight: bold;
    background: var(--stripe);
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
          until you close or reload the tab. Your Auto / P2P / Relay choice
          is saved in <code>localStorage</code> and never leaves your device.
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
        <Article>
          <h1>Privacy policy</h1>
          <Updated>Last updated {LAST_UPDATED}</Updated>
          {SECTIONS.map(({ id, title, body }) => (
            <section key={id} id={id}>
              <h2>{title}</h2>
              {body}
            </section>
          ))}
        </Article>
        <aside>
          <Box title="In short">
            <Summary>
              {SUMMARY.map(([term, text]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </Summary>
          </Box>
          <Box title="On this page">
            <Contents>
              {SECTIONS.map(({ id, title }) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </Contents>
          </Box>
        </aside>
      </Page>
      <Footer />
    </>
  );
};

const Page = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  align-items: start;
  gap: 24px;
  padding: 20px;

  @media (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px 12px;

    /* The short version first. */
    > aside {
      order: -1;
    }
  }
`;

const Article = styled.main`
  h1 {
    font-family: var(--font-logo);
    font-size: 28px;
    line-height: 34px;
    color: var(--heading);
  }

  section {
    margin-top: 24px;
  }

  h2 {
    margin-bottom: 10px;
    padding-bottom: 3px;
    border-bottom: 1px solid var(--line);
    font-size: 16px;
    color: var(--heading);
  }

  p + p,
  li + li {
    margin-top: 10px;
  }

  ul {
    padding-left: 20px;
  }

  code {
    font-family: var(--font-code);
  }
`;

const Updated = styled.p`
  color: var(--muted);
`;

const Summary = styled.dl`
  dt {
    font-weight: bold;
  }

  div + div {
    margin-top: 8px;
  }
`;

const Contents = styled.ul`
  padding-left: 18px;

  a {
    display: inline-block;
    padding: 2px 0;
  }
`;

export default PrivacyPolicy;
