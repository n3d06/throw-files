import { useHistory } from "react-router-dom";
import styled from "styled-components";
import { Button, Footer } from "../../components";
import { usePageMeta } from "../../utils/page-meta";

const NotFound = () => {
  const history = useHistory();
  usePageMeta("Page not found · ThrowFiles", null);

  return (
    <>
      <Container>
        <h1>Page not found</h1>
        <p>Check the address, or start from the transfer page.</p>
        <Button variant="primary" onClick={() => history.push("/")}>
          Go to transfer
        </Button>
      </Container>
      <Footer />
    </>
  );
};

const Container = styled.main`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex: 1;
  padding: 18vh 16px 56px;
  text-align: center;

  h1 {
    font-size: 28px;
    line-height: 36px;
    font-weight: 500;
    letter-spacing: -0.02em;
  }

  p {
    margin-bottom: 16px;
    color: var(--muted);
  }
`;

export default NotFound;
