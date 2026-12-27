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
  padding: 26vh 16px 56px;
  text-align: center;

  h1 {
    font-size: 26px;
    line-height: 34px;
    font-weight: 600;
  }

  p {
    margin-bottom: 12px;
    color: var(--md-on-surface-variant);
  }
`;

export default NotFound;
